# CAD Flow

自然言語から 3D CAD モデルを生成し、ブラウザ上でプレビューできる Web アプリケーションです。

## 概要

1. 自然言語で作りたいものを説明
2. Claude が設計概要と CadQuery コードを生成
3. CadQuery で STEP ファイルを生成
4. ブラウザ上で 3D プレビュー

## アーキテクチャ

```
┌─────────────────────────────────────────────────────────────┐
│                    CAD Flow (React)                         │
│                    http://localhost:3001                    │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  自然言語入力 → 設計概要 → CadQuery コード → 3D表示  │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
         │ WebSocket              │ HTTP POST
         ↓                        ↓
┌─────────────────────┐  ┌─────────────────────┐
│  sync_claude        │  │  CadQuery API       │
│  Port: 53000        │  │  Port: 8081         │
│  Claude CLI 管理    │  │  Python 実行環境    │
│  REST + WebSocket   │  │  STEP ファイル生成  │
└─────────────────────┘  └─────────────────────┘
         │
         ↓
┌─────────────────────┐
│  Claude CLI         │
│  (claude コマンド)  │
└─────────────────────┘
```

## 機能

- **自然言語からの CAD 生成**: Claude が CadQuery コードを自動生成
- **STEP ファイルのブラウザ表示**: EmbeddedViewer による 3D プレビュー
- **回転・ズーム・パン操作**: マウス/タッチでインタラクティブ操作
- **パーツリスト表示**: モデル内のノード構造を表示
- **Explode view（爆発図）**: スライダーでパーツを展開表示

## 必要条件

- Node.js 18+
- Python 3.10+
- [sync_claude](https://github.com/tocynet/sync_claude) - Claude CLI セッション管理
- CadQuery (`pip install cadquery-ocp cadquery`)

## クイックスタート

### 1. 依存関係のインストール

```bash
# フロントエンド
cd web && npm install && cd ..

# CadQuery Python 環境
python -m venv .venv
source .venv/bin/activate
pip install cadquery-ocp cadquery
```

### 2. sync_claude の設定

cad-flow の作業ディレクトリを sync_claude に登録：

```bash
# sync_claude の data/directories.json に追加
{
  "name": "cad-flow",
  "path": "/path/to/cad-flow",
  "description": "CAD Flow プロジェクト"
}
```

CORS 設定（sync_claude の `.env`）：

```
CORS_ORIGINS=http://localhost:3001
```

### 3. サーバー起動

```bash
# ターミナル 1: sync_claude
cd ~/repos/sync_claude && bun run dev

# ターミナル 2: CadQuery API
cd /path/to/cad-flow
source .venv/bin/activate
python api/server.py

# ターミナル 3: フロントエンド
cd /path/to/cad-flow/web && npm run dev
```

### 4. アクセス

ブラウザで http://localhost:3001 を開く

## ポート構成

| サービス | ポート | 説明 |
|---------|--------|------|
| CAD Flow UI | 3001 | React フロントエンド |
| sync_claude | 53000 | Claude CLI 管理 API |
| CadQuery API | 8081 | Python STEP 生成 |

## sync_claude 連携

cad-flow は [sync_claude](https://github.com/tocynet/sync_claude) を使って Claude CLI セッションを管理しています。

### 現在使用している機能

- **REST API**: セッション作成、メッセージ送信
- **WebSocket**: リアルタイムストリーミング応答

### 将来の拡張（未実装）

sync_claude は以下の機能も提供していますが、cad-flow では現在未使用です：

#### MCP ツール承認機能

Claude が MCP ツールを使用する際の承認ダイアログを Web UI で表示できます。

```
sync_claude の機能:
- PreToolUse hooks で MCP ツール使用を検知
- /api/permissions で承認リクエスト管理
- WebSocket で permission_request イベント通知
- /api/permissions/:id/approve|deny で承認/拒否
```

cad-flow で実装する場合：
1. WebSocket で `permission_request` イベントを受信
2. 承認ダイアログ UI を表示
3. `/api/permissions/:id/approve` または `/deny` を呼び出し

#### Webhook 連携

WebSocket に接続していない外部システム向けの通知機能：

```
sync_claude の機能:
- /api/webhooks/register で Webhook URL 登録
- permission_request, permission_resolved イベント通知
```

詳細: [sync_claude README](https://github.com/tocynet/sync_claude)

## プロジェクト構成

```
cad-flow/
├── web/                    # React フロントエンド
│   ├── src/
│   │   ├── App.tsx         # メインアプリ
│   │   ├── ModelViewer.tsx # 3D ビューアコンポーネント
│   │   ├── api.ts          # API クライアント
│   │   └── App.css         # スタイル
│   ├── vite.config.ts      # Vite 設定（プロキシ含む）
│   └── package.json
├── api/
│   └── server.py           # CadQuery 実行 API
├── docs/
│   └── plan.md             # 設計計画書
├── TODO.md                 # タスク管理
└── README.md
```

## 技術スタック

### フロントエンド
- React + TypeScript
- Vite
- online-3d-viewer (EmbeddedViewer)

### バックエンド
- Python (CadQuery)
- sync_claude (Claude CLI 管理)

## CadQuery コード生成の制約

Claude に安定した CadQuery コードを生成させるため、以下の制約をプロンプトに含めています：

- `revolve()` 使用禁止（BRep_API エラーの原因）
- `sweep()` は単純なパスのみ
- タイヤ/ホイールは `cylinder()` で簡略化
- `union()` は段階的に結合

## ドキュメント

- [計画書](docs/plan.md)
- [TODO](TODO.md)

## ライセンス

MIT
