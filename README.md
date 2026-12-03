# 在庫管理システム（モック）

製造業向けの在庫管理画面のモックです。React + TypeScript で作り、AWS Amplify で公開しています。
データはすべてコード内の固定データで、登録・更新しても保存はされません。

## 画面

| メニュー | 内容 |
|---|---|
| ホーム | 総在庫数・在庫金額・要補充品目、最近の入出庫と受発注 |
| 受発注 | 受注・発注の一覧、絞り込み、登録・編集・削除 |
| 入荷 / 出荷 | 入荷・出荷の入力フォーム |
| 在庫一覧 | 品目ごとの在庫（数量／金額の切替）、検索、編集 |
| 入出庫履歴 | 月別の入出庫一覧、区分で絞り込み |
| 集計 | ピボットテーブル（行・列・値・期間を選択）、CSV出力 |

## 動かし方

Node.js 24 が必要です（`.nvmrc` 参照）。

```bash
npm install
npm start        # http://localhost:3000
npm run build    # build/ に本番用ファイルを出力
```

## ファイル構成

```
src/
  App.tsx              画面全体、ホーム・在庫一覧・入出庫履歴・入力フォーム
  Menu.tsx             左メニュー
  OrderManagement.tsx  受発注
  Reports.tsx          集計（ピボットテーブル）
  analytics.ts         Google アナリティクス
  App.css              スタイル
```

`public/api/`、`db.json`、`deploy-local.js`、`amplify/backend/` は以前の API 試作の名残で、今の画面からは使っていません。

## デプロイ

GitHub の `main` に push すると Amplify が自動でビルド・公開します。ビルド手順は `amplify.yml` にあります（Node 24 に切り替えてから `npm ci` → `npm run build`）。

## Google アナリティクス

- 測定IDは `.env.production` の `REACT_APP_GA_ID` に書いてあります。本番ビルドのときだけ有効で、`npm start` では送信しません。
- 送るのは画面名（page_view）と操作の種類（`csv_export`、`register`）だけです。ユーザー名・取引先・金額は送りません。
- 実装は `src/analytics.ts` です。
