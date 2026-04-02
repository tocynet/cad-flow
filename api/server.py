"""
CadQuery 実行 API サーバー
生成された CadQuery コードを実行して STEP ファイルを出力する
"""

import os
import sys
import uuid
import tempfile
import traceback
from http.server import HTTPServer, BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlparse
import json

# 出力ディレクトリ
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "..", "output")
os.makedirs(OUTPUT_DIR, exist_ok=True)


class CadQueryHandler(BaseHTTPRequestHandler):
    def _set_cors_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def do_OPTIONS(self):
        self.send_response(200)
        self._set_cors_headers()
        self.end_headers()

    def do_GET(self):
        """STEP ファイルのダウンロード"""
        parsed = urlparse(self.path)

        if parsed.path.startswith("/output/"):
            filename = os.path.basename(parsed.path)
            filepath = os.path.join(OUTPUT_DIR, filename)

            if os.path.exists(filepath):
                self.send_response(200)
                self.send_header("Content-Type", "application/step")
                self.send_header(
                    "Content-Disposition", f'attachment; filename="{filename}"'
                )
                self._set_cors_headers()
                self.end_headers()

                with open(filepath, "rb") as f:
                    self.wfile.write(f.read())
            else:
                self.send_response(404)
                self._set_cors_headers()
                self.end_headers()
                self.wfile.write(b"File not found")
        else:
            self.send_response(404)
            self._set_cors_headers()
            self.end_headers()

    def do_POST(self):
        """CadQuery コードを実行して STEP ファイルを生成"""
        if self.path != "/execute":
            self.send_response(404)
            self._set_cors_headers()
            self.end_headers()
            return

        content_length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_length).decode("utf-8")

        try:
            data = json.loads(body)
            code = data.get("code", "")

            if not code:
                self.send_response(400)
                self._set_cors_headers()
                self.end_headers()
                self.wfile.write(json.dumps({"error": "No code provided"}).encode())
                return

            # ユニークなファイル名を生成
            file_id = str(uuid.uuid4())[:8]
            output_filename = f"model_{file_id}.step"
            output_path = os.path.join(OUTPUT_DIR, output_filename)

            # コードを修正: 出力パスを上書き
            modified_code = self._modify_code_for_output(code, output_path)

            # コードを実行
            exec_globals = {"__name__": "__main__"}
            exec(modified_code, exec_globals)

            # ファイルが生成されたか確認
            if os.path.exists(output_path):
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self._set_cors_headers()
                self.end_headers()

                response = {
                    "success": True,
                    "filename": output_filename,
                    "url": f"/output/{output_filename}",
                }
                self.wfile.write(json.dumps(response).encode())
            else:
                self.send_response(500)
                self.send_header("Content-Type", "application/json")
                self._set_cors_headers()
                self.end_headers()

                response = {"error": "STEP file was not generated"}
                self.wfile.write(json.dumps(response).encode())

        except Exception as e:
            self.send_response(500)
            self.send_header("Content-Type", "application/json")
            self._set_cors_headers()
            self.end_headers()

            response = {"error": str(e), "traceback": traceback.format_exc()}
            self.wfile.write(json.dumps(response).encode())

    def _modify_code_for_output(self, code: str, output_path: str) -> str:
        """コード内の出力パスを指定のパスに置換"""
        import re

        # パターン1: cq.exporters.export(..., "xxx.step") - 文字列リテラル
        pattern1 = r'cq\.exporters\.export\s*\(\s*([^,]+)\s*,\s*["\']([^"\']+)["\']\s*\)'
        replacement1 = f'cq.exporters.export(\\1, "{output_path}")'
        modified = re.sub(pattern1, replacement1, code)

        # パターン2: cq.exporters.export(..., variable) - 変数
        if modified == code:
            pattern2 = r'cq\.exporters\.export\s*\(\s*([^,]+)\s*,\s*(\w+)\s*\)'
            replacement2 = f'cq.exporters.export(\\1, "{output_path}")'
            modified = re.sub(pattern2, replacement2, code)

        # 変更がなかった場合、コードの最後に export を追加
        if modified == code and "cq.exporters.export" not in code:
            # 最後の変数名を推測（result, bracket, model など）
            var_patterns = [
                r"(\w+)\s*=\s*\(\s*cq\.Workplane",  # var = (cq.Workplane...
                r"(\w+)\s*=\s*cq\.Workplane",  # var = cq.Workplane...
            ]
            var_name = "result"
            for pattern in var_patterns:
                matches = re.findall(pattern, code)
                if matches:
                    var_name = matches[-1]
                    break

            modified += f'\n\ncq.exporters.export({var_name}, "{output_path}")'

        return modified

    def log_message(self, format, *args):
        print(f"[CadQuery API] {args[0]}")


def run_server(port=8081):
    server = HTTPServer(("0.0.0.0", port), CadQueryHandler)
    print(f"CadQuery API server running on http://localhost:{port}")
    print(f"Output directory: {OUTPUT_DIR}")
    server.serve_forever()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8081
    run_server(port)
