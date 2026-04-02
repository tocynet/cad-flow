# TODO

## Phase 0: 自然言語 → CadQuery → STEP 生成

### UI 構築
- [ ] Vite + React でフロントエンド構築
- [ ] 自然言語入力フォーム作成
- [ ] 設計概要表示エリア作成
- [ ] CadQuery コード表示エリア作成
- [ ] STEP 生成・ダウンロード機能

### バックエンド連携
- [ ] sync_claude API との連携（自然言語 → 設計概要 → CadQuery）
- [ ] CadQuery 実行環境セットアップ（Python）
- [ ] STEP ファイル生成 API

---

## Phase 1: パターンA（最短）- Online 3D Viewer セットアップ

- [x] Online 3D Viewer をローカルにセットアップ
- [ ] STEP ファイルを読み込む UI を作成
- [ ] ビューアを Web ページに埋め込む

## Phase 2: パターンB（本命）- STEP → glTF 変換 → Three.js 表示

### 変換スクリプト
- [ ] FreeCAD または Open Cascade を使った STEP → glTF 変換スクリプト作成
- [ ] バッチ変換対応

### Three.js ビューア
- [ ] Three.js で glTF を読み込むビューア実装
- [ ] OrbitControls によるカメラ操作追加
- [ ] ライティング設定

### インフラ
- [ ] Vite または Next.js でプロジェクト構築
- [ ] 開発サーバ設定

## Phase 3: パターンC（応用）- パーツ分解・制御

- [ ] パーツ単位での分解機能
- [ ] 表示 ON/OFF 切り替え
- [ ] 爆発図表示（explode view）

## 追加機能（優先度低）

- [ ] 複数モデル切り替え
- [ ] カラー設定
- [ ] マテリアル調整
- [ ] モバイル対応

## 完了済み

- [x] 要件定義・計画策定 (docs/plan.md)
