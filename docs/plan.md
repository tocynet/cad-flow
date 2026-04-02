# 目的
CadQueryで生成したSTEPファイルを、Webブラウザ上で3D表示できるビューアを構築したい。

# 要件
- STEPファイル（.step / .stp）をブラウザで表示できる
- オープンソースライブラリのみ使用
- ローカル環境またはWebサーバ上で動作
- 回転・ズーム・パン操作が可能
- 将来的にECサイトへ組み込み可能な構成

# 前提
- STEPは直接WebGLで描画できないため、内部的にメッシュ化が必要
- CadQueryでSTEPを生成済み
- Node.js または Python環境は利用可能

# 実装方針（優先度順）

## パターンA（最短）
Online 3D Viewerを使用する

要件：
- GitHubから導入可能
- ブラウザ上でSTEPを直接読み込み可能
- Three.jsベース
- OCCT（Open Cascade）によるSTEP解析

やること：
1. Online 3D Viewerをローカルにセットアップ
2. STEPファイルを読み込むUIを作る
3. ビューアをWebページに埋め込む

---

## パターンB（本命・拡張性あり）
STEP → glTF変換 → Three.js表示

構成：
STEP → glTF（サーバ変換）→ Three.js

やること：
1. STEPファイルをglTFに変換するスクリプト作成
   - FreeCAD または Open Cascade 使用
2. Three.jsでglTFを読み込むビューア実装
3. カメラ操作（OrbitControls）を追加
4. 将来的に複数パーツ・アセンブリ対応

メリット：
- 軽量で高速
- ECサイトに組み込みやすい
- カスタマイズ性が高い

---

## パターンC（応用）
STEPを分解してパーツごとに表示

構成：
STEP → 複数メッシュ → 個別制御

やること：
- パーツ単位で分解
- 表示ON/OFF
- 爆発図表示（explode view）

---

# 非推奨
- STEPを直接Three.jsで扱おうとする（不可）
- STLのみで運用（設計情報が失われる）
- DXFを3D用途に使う

---

# 技術スタック候補

## フロントエンド
- Three.js
- OrbitControls
- Vite または Next.js

## バックエンド
- Python（FreeCAD / CadQuery）
- Node.js（変換スクリプト）

## CAD変換
- FreeCAD（STEP → メッシュ → glTF）
- Open Cascade

---

# 成果物
- Webブラウザで動作する3Dビューア
- STEPファイルを読み込んで表示できる
- 将来的にECサイトに埋め込み可能

---

# 追加要件（あれば）
- 複数モデル切り替え
- カラー設定
- マテリアル調整
- モバイル対応

---

# 補足
STEPはBRep（数式ベース）なので、必ずメッシュ化（ポリゴン化）してから描画すること。

