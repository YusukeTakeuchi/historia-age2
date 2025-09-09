# historia-age2

人物の生没情報を Wikidata から取得し、指定した年ごとの年齢と没後年数を一覧表示します。

## 開発（ローカル）

1. Node.js 18+ を用意
2. 依存関係をインストール

```bash
npm i
```

3. 開発サーバを起動

```bash
npm run dev
```

4. ブラウザで `http://localhost:5173` を開く

## 実装メモ

- GitHub Pages へのデプロイ
  - 本リポジトリは GitHub Pages（Project Pages）に対応済みです。
  - セットアップ手順:
    1. GitHub の Settings → Pages で「GitHub Actions」に設定
    2. デフォルトブランチを `main` に（workflow は main への push で起動）
    3. `.github/workflows/deploy.yml` がビルド→`dist/` を Pages へ公開します
  - Vite の `base` は CI 上で自動的に `/<repo>/` に設定されます（`vite.config.ts`）。
  - SPA リロード対策のため、ビルド後に `404.html` を `index.html` のコピーとして配置しています。

- Wikidata 連携は `wikibase-sdk` を使用（`src/wikidata.ts`）。
- 年齢/没後年数計算は `src/domain.ts` に集約。
- 最小 UI はプレーン DOM + TypeScript（`index.html`, `src/main.ts`）。
