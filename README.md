# CAD Flow

CadQuery で生成した STEP ファイルを Web ブラウザ上で 3D 表示するビューアです。

## 概要

STEP ファイル（.step / .stp）をブラウザで閲覧できる 3D ビューアを提供します。将来的に EC サイトへの組み込みを想定した構成になっています。

## 機能

- STEP ファイルのブラウザ表示
- 回転・ズーム・パン操作
- 複数パーツ・アセンブリ対応（予定）
- 爆発図表示（予定）

## 技術スタック

### フロントエンド
- Three.js
- OrbitControls
- Vite / Next.js

### バックエンド
- Python（FreeCAD / CadQuery）
- Node.js

### CAD 変換
- FreeCAD（STEP → メッシュ → glTF）
- Open Cascade

## 実装パターン

### パターン A（最短）
Online 3D Viewer を使用した直接表示

### パターン B（本命）
STEP → glTF 変換 → Three.js 表示

### パターン C（応用）
パーツ分解・個別制御・爆発図表示

## セットアップ

```bash
# 依存関係のインストール
npm install

# 開発サーバ起動
npm run dev
```

## 要件

- Node.js 18+
- Python 3.10+（変換スクリプト使用時）
- FreeCAD（STEP → glTF 変換時）

## ドキュメント

- [計画書](docs/plan.md)
- [TODO](TODO.md)

## ライセンス

MIT
