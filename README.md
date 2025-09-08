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

- Wikidata 連携は `wikibase-sdk` を使用（`src/wikidata.ts`）。
- 年齢/没後年数計算は `src/domain.ts` に集約。
- 最小 UI はプレーン DOM + TypeScript（`index.html`, `src/main.ts`）。

