# 人狼ゲームアプリケーション 基本設計書

## 1. システム概要

### 1.1 システム名
人狼ゲームWebアプリケーション

### 1.2 システムの目的
オンラインで人狼ゲームを楽しめるWebアプリケーションを開発し、ユーザーがいつでもどこでも人狼ゲームを楽しめる環境を提供する。

### 1.3 システム構成
- **フロントエンド**: React + TypeScript
- **バックエンド**: Java + Spring Boot
- **データベース**: PostgreSQL + Redis
- **通信**: HTTP/HTTPS + WebSocket

## 2. システムアーキテクチャ

### 2.1 全体構成図
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   フロントエンド   │    │     バックエンド   │    │    データベース   │
│   (React)       │◄──►│  (Spring Boot)  │◄──►│  (PostgreSQL)   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   WebSocket     │    │     キャッシュ     │    │     セッション     │
│   (リアルタイム)  │    │     (Redis)      │    │     (Redis)      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### 2.2 レイヤー構成
```
┌─────────────────────────────────────────────────────────────┐
│                        プレゼンテーション層                        │
│                    (React Components)                      │
├─────────────────────────────────────────────────────────────┤
│                        ビジネスロジック層                        │
│                    (Spring Boot Services)                  │
├─────────────────────────────────────────────────────────────┤
│                        データアクセス層                        │
│                    (Repository Layer)                      │
├─────────────────────────────────────────────────────────────┤
│                        データ層                              │
│                    (PostgreSQL + Redis)                    │
└─────────────────────────────────────────────────────────────┘
```

## 3. データベース設計

### 3.1 ER図
```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   ユーザー     │    │    ゲーム      │    │   ゲーム履歴   │
├─────────────┤    ├─────────────┤    ├─────────────┤
│ id (PK)    │    │ id (PK)    │    │ id (PK)    │
│ username   │    │ name       │    │ game_id    │
│ email      │    │ max_players│    │ user_id    │
│ password   │    │ status     │    │ role       │
│ avatar     │    │ created_at │    │ result     │
│ created_at │    │ started_at │    │ created_at │
└─────────────┘    └─────────────┘    └─────────────┘
       │                   │                   │
       │                   │                   │
       └───────────────────┼───────────────────┘
                           │
                           ▼
                   ┌─────────────┐
                   │  ゲーム参加者  │
                   ├─────────────┤
                   │ id (PK)    │
                   │ game_id    │
                   │ user_id    │
                   │ role       │
                   │ is_alive   │
                   └─────────────┘
```

### 3.2 テーブル定義

#### 3.2.1 ユーザーテーブル (users)
| カラム名 | データ型 | 制約 | 説明 |
|---------|---------|------|------|
| id | BIGINT | PRIMARY KEY, AUTO_INCREMENT | ユーザーID |
| username | VARCHAR(50) | NOT NULL, UNIQUE | ユーザー名 |
| email | VARCHAR(255) | NOT NULL, UNIQUE | メールアドレス |
| password | VARCHAR(255) | NOT NULL | ハッシュ化されたパスワード |
| avatar | VARCHAR(255) | NULL | アバター画像URL |
| bio | TEXT | NULL | 自己紹介 |
| total_games | INT | DEFAULT 0 | 総ゲーム参加回数 |
| wins | INT | DEFAULT 0 | 勝利回数 |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | 作成日時 |
| updated_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | 更新日時 |

#### 3.2.2 ゲームテーブル (games)
| カラム名 | データ型 | 制約 | 説明 |
|---------|---------|------|------|
| id | BIGINT | PRIMARY KEY, AUTO_INCREMENT | ゲームID |
| name | VARCHAR(100) | NOT NULL | ゲーム名 |
| max_players | INT | NOT NULL | 最大プレイヤー数 |
| current_players | INT | DEFAULT 0 | 現在のプレイヤー数 |
| status | ENUM('waiting', 'playing', 'finished') | DEFAULT 'waiting' | ゲーム状態 |
| password | VARCHAR(255) | NULL | ルームパスワード |
| is_public | BOOLEAN | DEFAULT true | 公開フラグ |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | 作成日時 |
| started_at | TIMESTAMP | NULL | 開始日時 |
| finished_at | TIMESTAMP | NULL | 終了日時 |

#### 3.2.3 ゲーム参加者テーブル (game_players)
| カラム名 | データ型 | 制約 | 説明 |
|---------|---------|------|------|
| id | BIGINT | PRIMARY KEY, AUTO_INCREMENT | 参加者ID |
| game_id | BIGINT | NOT NULL, FOREIGN KEY | ゲームID |
| user_id | BIGINT | NOT NULL, FOREIGN KEY | ユーザーID |
| role | ENUM('werewolf', 'villager', 'seer', 'medium', 'knight') | NOT NULL | 役職 |
| is_alive | BOOLEAN | DEFAULT true | 生存フラグ |
| joined_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | 参加日時 |

#### 3.2.4 ゲーム履歴テーブル (game_history)
| カラム名 | データ型 | 制約 | 説明 |
|---------|---------|------|------|
| id | BIGINT | PRIMARY KEY, AUTO_INCREMENT | 履歴ID |
| game_id | BIGINT | NOT NULL, FOREIGN KEY | ゲームID |
| user_id | BIGINT | NOT NULL, FOREIGN KEY | ユーザーID |
| role | ENUM('werewolf', 'villager', 'seer', 'medium', 'knight') | NOT NULL | 役職 |
| result | ENUM('win', 'lose') | NOT NULL | 結果 |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | 作成日時 |

#### 3.2.5 チャットメッセージテーブル (chat_messages)
| カラム名 | データ型 | 制約 | 説明 |
|---------|---------|------|------|
| id | BIGINT | PRIMARY KEY, AUTO_INCREMENT | メッセージID |
| game_id | BIGINT | NOT NULL, FOREIGN KEY | ゲームID |
| user_id | BIGINT | NOT NULL, FOREIGN KEY | ユーザーID |
| message | TEXT | NOT NULL | メッセージ内容 |
| type | ENUM('public', 'werewolf', 'villager') | DEFAULT 'public' | チャットタイプ |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | 作成日時 |

## 4. フロントエンド設計

### 4.1 コンポーネント構成
```
src/
├── components/
│   ├── common/
│   │   ├── Header.tsx
│   │   ├── Footer.tsx
│   │   ├── Loading.tsx
│   │   └── ErrorBoundary.tsx
│   ├── auth/
│   │   ├── LoginForm.tsx
│   │   ├── RegisterForm.tsx
│   │   └── ProfileForm.tsx
│   ├── game/
│   │   ├── GameRoom.tsx
│   │   ├── GameBoard.tsx
│   │   ├── PlayerList.tsx
│   │   ├── Chat.tsx
│   │   └── Vote.tsx
│   └── lobby/
│       ├── RoomList.tsx
│       ├── RoomCreate.tsx
│       └── RoomJoin.tsx
├── pages/
│   ├── Home.tsx
│   ├── Login.tsx
│   ├── Register.tsx
│   ├── Profile.tsx
│   ├── Lobby.tsx
│   └── Game.tsx
├── hooks/
│   ├── useAuth.ts
│   ├── useGame.ts
│   └── useWebSocket.ts
├── services/
│   ├── api.ts
│   ├── authService.ts
│   └── gameService.ts
├── store/
│   ├── authSlice.ts
│   ├── gameSlice.ts
│   └── store.ts
└── types/
    ├── user.ts
    ├── game.ts
    └── chat.ts
```

### 4.2 状態管理設計
```typescript
// Redux Store の構造
interface RootState {
  auth: {
    user: User | null;
    isAuthenticated: boolean;
    loading: boolean;
    error: string | null;
  };
  game: {
    currentGame: Game | null;
    gameState: GameState;
    players: Player[];
    chat: ChatMessage[];
    loading: boolean;
    error: string | null;
  };
  lobby: {
    rooms: GameRoom[];
    loading: boolean;
    error: string | null;
  };
}
```

## 5. バックエンド設計

### 5.1 パッケージ構成
```
src/main/java/com/werewolf/
├── WerewolfApplication.java
├── config/
│   ├── SecurityConfig.java
│   ├── WebSocketConfig.java
│   └── RedisConfig.java
├── controller/
│   ├── AuthController.java
│   ├── GameController.java
│   ├── UserController.java
│   └── WebSocketController.java
├── service/
│   ├── AuthService.java
│   ├── GameService.java
│   ├── UserService.java
│   └── WebSocketService.java
├── repository/
│   ├── UserRepository.java
│   ├── GameRepository.java
│   ├── GamePlayerRepository.java
│   └── ChatMessageRepository.java
├── model/
│   ├── User.java
│   ├── Game.java
│   ├── GamePlayer.java
│   └── ChatMessage.java
├── dto/
│   ├── LoginRequest.java
│   ├── RegisterRequest.java
│   ├── GameCreateRequest.java
│   └── ChatMessageRequest.java
└── security/
    ├── JwtTokenProvider.java
    └── UserDetailsServiceImpl.java
```

### 5.2 API設計

#### 5.2.1 認証API
```
POST /api/auth/register - ユーザー登録
POST /api/auth/login    - ユーザーログイン
POST /api/auth/logout   - ユーザーログアウト
GET  /api/auth/profile  - プロフィール取得
PUT  /api/auth/profile  - プロフィール更新
```

#### 5.2.2 ゲームAPI
```
GET    /api/games           - ゲーム一覧取得
POST   /api/games           - ゲーム作成
GET    /api/games/{id}      - ゲーム詳細取得
POST   /api/games/{id}/join - ゲーム参加
POST   /api/games/{id}/start - ゲーム開始
POST   /api/games/{id}/vote - 投票
POST   /api/games/{id}/action - 夜のアクション
```

#### 5.2.3 ユーザーAPI
```
GET /api/users/{id}         - ユーザー情報取得
GET /api/users/{id}/stats   - 統計情報取得
GET /api/users/{id}/history - ゲーム履歴取得
```

### 5.3 WebSocket設計
```java
@MessageMapping("/game/{gameId}/chat")
@SendTo("/topic/game/{gameId}")
public ChatMessage handleChat(ChatMessageRequest request) {
    // チャットメッセージ処理
}

@MessageMapping("/game/{gameId}/vote")
@SendTo("/topic/game/{gameId}")
public VoteResult handleVote(VoteRequest request) {
    // 投票処理
}
```

## 6. セキュリティ設計

### 6.1 認証・認可
- JWTトークンによる認証
- パスワードのハッシュ化（BCrypt）
- セッション管理（Redis）
- 権限ベースのアクセス制御

### 6.2 データ保護
- HTTPS通信の強制
- SQLインジェクション対策
- XSS対策
- CSRF対策

### 6.3 不正行為防止
- ゲームデータの整合性チェック
- 異常な行動パターンの検出
- レート制限の実装

## 7. パフォーマンス設計

### 7.1 キャッシュ戦略
- Redisによるセッション管理
- ゲーム状態のキャッシュ
- ユーザー情報のキャッシュ

### 7.2 データベース最適化
- インデックスの適切な設定
- クエリの最適化
- コネクションプールの設定

### 7.3 非同期処理
- WebSocketによるリアルタイム通信
- バックグラウンドジョブの活用
- 非同期メッセージング

## 8. 監視・ログ設計

### 8.1 ログ管理
- アクセスログ
- エラーログ
- ゲーム進行ログ
- セキュリティログ

### 8.2 監視項目
- システムリソース（CPU、メモリ、ディスク）
- データベースパフォーマンス
- WebSocket接続数
- エラー率

### 8.3 アラート設定
- システムダウン時の通知
- パフォーマンス劣化時の通知
- セキュリティインシデント時の通知

## 9. デプロイ・運用設計

### 9.1 環境構成
- 開発環境（Development）
- ステージング環境（Staging）
- 本番環境（Production）

### 9.2 デプロイ戦略
- CI/CDパイプラインの構築
- ブルー・グリーンデプロイ
- ロールバック機能

### 9.3 バックアップ・復旧
- データベースの定期バックアップ
- ログファイルのアーカイブ
- 障害時の復旧手順

## 10. テスト設計

### 10.1 テスト戦略
- 単体テスト（Unit Test）
- 統合テスト（Integration Test）
- E2Eテスト（End-to-End Test）
- パフォーマンステスト

### 10.2 テスト環境
- テスト用データベース
- モックサービスの活用
- テストデータの管理

---

**作成日：** 2025年1月27日  
**作成者：** 開発チーム  
**バージョン：** 1.0  
**承認者：** プロジェクトマネージャー
