# データベース設計

## 概要

人狼ゲームアプリケーションのデータベース設計です。DBML（Database Markup Language）を使用して設計を行い、PostgreSQLでの実装を想定しています。

## ファイル構成

```
database/
├── schema.dbml          # メインのDBMLファイル
├── README.md            # このファイル
├── migrations/          # SQLマイグレーションファイル
└── diagrams/            # 生成されたER図
```

## テーブル一覧

### 1. users（ユーザー）
- ユーザー認証・プロフィール情報
- 統計情報（ゲーム参加回数、勝敗数など）

### 2. games（ゲーム）
- ゲームルームの基本情報
- ゲーム状態、フェーズ管理

### 3. game_players（ゲーム参加者）
- ゲームへの参加者情報
- 役職、生存状態、ホスト情報

### 4. game_history（ゲーム履歴）
- 完了したゲームの結果記録
- 統計データの基盤

### 5. chat_messages（チャットメッセージ）
- ゲーム内のチャット履歴
- 全体・陣営別・システムメッセージ

### 6. votes（投票）
- 処刑投票、夜のアクション投票
- フェーズ・日数別の投票記録

### 7. game_actions（ゲームアクション）
- プレイヤーの行動履歴
- JSONBで柔軟なデータ保存

### 8. user_sessions（セッション）
- ユーザーセッション管理
- Redis代替としての実装

## DBMLファイルの使用方法

### 1. オンラインエディタ
[dbdiagram.io](https://dbdiagram.io/) で `schema.dbml` を開いてER図を確認できます。

### 2. ローカルツール
```bash
# DBML CLIツールのインストール
npm install -g @dbml/cli

# SQL DDLの生成
dbml2sql database/schema.dbml --postgres

# ER図の生成（PNG）
dbml2image database/schema.dbml --output database/diagrams/er-diagram.png
```

### 3. IDEプラグイン
- VSCode: "DBML Preview" プラグイン
- IntelliJ IDEA: "Database Tools and SQL" プラグイン

## 設計のポイント

### 1. パフォーマンス
- 適切なインデックス設定
- 複合インデックスでの効率的なクエリ
- JSONBでの柔軟なデータ保存

### 2. 拡張性
- 役職の追加に対応
- ゲームルールの変更に対応
- 統計機能の拡張に対応

### 3. データ整合性
- 外部キー制約
- 適切なNOT NULL制約
- デフォルト値の設定

## マイグレーション

### 初期テーブル作成
```bash
# PostgreSQLでの実行
psql -d werewolf_game -f database/migrations/001_initial_schema.sql
```

### スキーマ変更時
1. DBMLファイルを更新
2. 新しいマイグレーションファイルを作成
3. テスト環境で動作確認
4. 本番環境に適用

## 注意事項

- 本番環境でのスキーマ変更は慎重に行う
- バックアップを取得してからマイグレーションを実行
- ロールバック手順を事前に確認
- パフォーマンステストを実施

## 今後の拡張予定

- ゲーム設定のカスタマイズ機能
- ランキングシステム
- フレンド機能
- 通知システム
