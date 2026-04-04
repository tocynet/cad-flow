# TODO

## Phase 0: 自然言語 → CadQuery → STEP 生成 ✅

### UI 構築
- [x] Vite + React でフロントエンド構築
- [x] 自然言語入力フォーム作成
- [x] 設計概要表示エリア作成
- [x] CadQuery コード表示エリア作成
- [x] STEP 生成・ダウンロード機能

### バックエンド連携
- [x] sync_claude API との連携（自然言語 → 設計概要 → CadQuery）
- [x] CadQuery 実行環境セットアップ（Python）
- [x] STEP ファイル生成 API

---

## Phase 1: 3D ビューア埋め込み ✅

- [x] Online 3D Viewer をローカルにセットアップ
- [x] STEP ファイルを読み込む UI を作成
- [x] EmbeddedViewer で React に直接組み込み（シームレス読み込み）

---

## Phase 2: STEP → glTF 変換（スキップ）

EmbeddedViewer (online-3d-viewer) が STEP を直接読み込めるため、glTF 変換は不要と判断。

---

## Phase 3: パーツ分解・制御 🚧

- [x] パーツリスト表示（ノード構造の解析）
- [ ] 表示 ON/OFF 切り替え（実装済みだが動作未確認）
- [x] 爆発図表示（explode view）スライダー

**備考**: パーツ表示切り替えは `SetMeshesVisibility` API を使用。`meshUserData.originalMeshInstance.id.nodeId` でノード ID を取得しているが、モデルによっては構造が異なる可能性あり。

---

## 追加機能（優先度低）

- [ ] 複数モデル切り替え
- [ ] カラー設定
- [ ] マテリアル調整
- [ ] モバイル対応

---

## 将来の拡張（保留）

### sync_claude MCP ツール承認機能

Claude が MCP ツールを使用する際に、cad-flow 上で承認ダイアログを表示する機能。

**実装内容**:
1. WebSocket で `permission_request` イベントを受信
2. 承認ダイアログ UI コンポーネント作成
3. `/api/permissions/:id/approve` または `/deny` API 呼び出し

**参考**: [sync_claude README - Permissions API](https://github.com/tocynet/sync_claude)

### Webhook 連携

sync_claude の Webhook 機能を使った外部システム連携。現在は WebSocket で接続しているため不要。

---

## 完了済み

- [x] 要件定義・計画策定 (docs/plan.md)
- [x] Phase 0 完了
- [x] Phase 1 完了
- [x] CadQuery プロンプト最適化（revolve/sweep 制約追加）
