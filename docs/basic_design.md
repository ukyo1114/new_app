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

### 3.0 設計の特徴
- **UUID主キー**: PostgreSQL標準の`gen_random_uuid()`関数を使用
- **レーティングシステム**: Eloレーティング方式によるユーザー実力の数値化
- **チャンネルシステム**: 複数のチャンネルでゲームを管理
- **メッセージシステム**: チャンネルとゲームで分離されたメッセージ管理
- **返信機能**: メッセージへの返信をサポート（`parent_message_id`）
- **役職別戦績**: 各ユーザーの役職別の戦績を追跡
- **複合主キー**: 関連テーブルでの適切な複合主キーの使用

### 3.1 ER図
```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   ユーザー     │    │    チャンネル    │    │    ゲーム      │
├─────────────┤    ├─────────────┤    ├─────────────┤
│ id (UUID)  │    │ id (UUID)  │    │ id (UUID)  │
│ username   │    │ name       │    │ channel_id │
│ email      │    │ description│    │ player_count│
│ rating     │    │ admin_user │    │ status     │
│ games_played│   │ player_count│   │ created_at │
│ wins       │    │ created_at │    │ finished_at│
│ created_at │    │ updated_at │    └─────────────┘
│ updated_at │    └─────────────┘           │
└─────────────┘           │                 │
       │                 │                 │
       │                 ▼                 │
       │         ┌─────────────┐           │
       │         │ チャンネル参加者 │           │
       │         ├─────────────┤           │
       │         │ channel_id │           │
       │         │ user_id    │           │
       │         │ created_at │           │
       │         └─────────────┘           │
       │                 │                 │
       └─────────────────┼─────────────────┘
                         │                 │
                         ▼                 ▼
                 ┌─────────────┐    ┌─────────────┐
                 │  ゲーム参加者  │    │ 役職別戦績   │
                 ├─────────────┤    ├─────────────┤
                 │ game_id    │    │ user_id    │
                 │ user_id    │    │ role       │
                 │ role       │    │ total_games│
                 │ is_playing │    │ victories  │
                 │ joined_at  │    └─────────────┘
                 └─────────────┘
                         │
                         ▼
                 ┌─────────────┐    ┌─────────────┐
                 │ チャンネル    │    │  ゲーム      │
                 │ メッセージ    │    │ メッセージ    │
                 ├─────────────┤    ├─────────────┤
                 │ id (UUID)  │    │ id (UUID)  │
                 │ channel_id │    │ game_id    │
                 │ user_id    │    │ user_id    │
                 │ parent_msg │    │ parent_msg │
                 │ type       │    │ type       │
                 │ content    │    │ content    │
                 │ created_at │    │ created_at │
                 └─────────────┘    └─────────────┘
```

### 3.2 テーブル定義

#### 3.2.1 ユーザーテーブル (users)
| カラム名 | データ型 | 制約 | 説明 |
|---------|---------|------|------|
| id | UUID | PRIMARY KEY, gen_random_uuid() | ユーザーID |
| username | VARCHAR(50) | NOT NULL, UNIQUE | ユーザー名 |
| is_guest | BOOLEAN | NOT NULL, DEFAULT true | ゲストユーザーフラグ |
| email | VARCHAR(255) | UNIQUE | メールアドレス（ゲストの場合はnull） |
| password_hash | VARCHAR(255) | NULL | ハッシュ化されたパスワード（ゲストの場合はnull） |
| avatar_url | VARCHAR(500) | NULL | アバター画像URL |
| bio | TEXT | NULL | 自己紹介 |
| rating | INT | NOT NULL, DEFAULT 1000 | Eloレーティング（1000基準） |
| games_played | INT | NOT NULL, DEFAULT 0 | 総ゲーム参加回数 |
| wins | INT | NOT NULL, DEFAULT 0 | 総勝利回数 |
| created_at | TIMESTAMP | DEFAULT now() | 作成日時 |
| updated_at | TIMESTAMP | DEFAULT now() | 更新日時 |

#### 3.2.2 チャンネルテーブル (channels)
| カラム名 | データ型 | 制約 | 説明 |
|---------|---------|------|------|
| id | UUID | PRIMARY KEY, gen_random_uuid() | チャンネルID |
| name | VARCHAR(100) | NOT NULL, UNIQUE | チャンネル名 |
| description | TEXT | NULL | チャンネル説明 |
| password_enabled | BOOLEAN | NOT NULL, DEFAULT false | パスワードオンオフ |
| password_hash | VARCHAR(255) | NULL | パスワードハッシュ（パスワード有効時のみ） |
| admin_user_id | UUID | NOT NULL, FOREIGN KEY | 管理者ユーザーID |
| guest_forbidden | BOOLEAN | NOT NULL, DEFAULT false | ゲスト参加不可フラグ |
| player_count | INT | NOT NULL, DEFAULT 15 | 設定されたプレイヤー数（5-20人） |
| deleted_at | TIMESTAMP | NULL | ソフトデリート日時 |
| created_at | TIMESTAMP | DEFAULT now() | 作成日時 |
| updated_at | TIMESTAMP | DEFAULT now() | 更新日時 |

#### 3.2.3 ゲームテーブル (games)
| カラム名 | データ型 | 制約 | 説明 |
|---------|---------|------|------|
| id | UUID | PRIMARY KEY, gen_random_uuid() | ゲームID |
| channel_id | UUID | NOT NULL, FOREIGN KEY | チャンネルID |
| player_count | INT | NOT NULL | 設定されたプレイヤー数（5-15人） |
| status | game_result_enum | NOT NULL, DEFAULT 'running' | ゲーム状態 |
| created_at | TIMESTAMP | DEFAULT now() | 作成日時 |
| finished_at | TIMESTAMP | NULL | 終了日時 |

#### 3.2.4 ゲーム参加者テーブル (game_players)
| カラム名 | データ型 | 制約 | 説明 |
|---------|---------|------|------|
| game_id | UUID | NOT NULL, FOREIGN KEY, COMPOSITE PK | ゲームID |
| user_id | UUID | NOT NULL, FOREIGN KEY, COMPOSITE PK | ユーザーID |
| role | role_enum | NOT NULL | 役職（村人、占い師、霊媒師、狩人、共有者、人狼、狂人、狂信者、妖狐、背徳者、観戦者） |
| is_playing | BOOLEAN | DEFAULT false | プレイ中フラグ |
| joined_at | TIMESTAMP | DEFAULT now() | 参加日時 |

#### 3.2.5 チャンネル参加者テーブル (channel_participants)
| カラム名 | データ型 | 制約 | 説明 |
|---------|---------|------|------|
| channel_id | UUID | NOT NULL, FOREIGN KEY, COMPOSITE PK | チャンネルID |
| user_id | UUID | NOT NULL, FOREIGN KEY, COMPOSITE PK | ユーザーID |
| created_at | TIMESTAMP | NOT NULL, DEFAULT now() | 参加日時 |

#### 3.2.6 チャンネルブロックユーザーテーブル (channel_blocked_users)
| カラム名 | データ型 | 制約 | 説明 |
|---------|---------|------|------|
| channel_id | UUID | NOT NULL, FOREIGN KEY, COMPOSITE PK | チャンネルID |
| user_id | UUID | NOT NULL, FOREIGN KEY, COMPOSITE PK | ユーザーID |
| created_at | TIMESTAMP | NOT NULL, DEFAULT now() | ブロック日時 |

#### 3.2.7 チャンネルメッセージテーブル (channel_messages)
| カラム名 | データ型 | 制約 | 説明 |
|---------|---------|------|------|
| id | UUID | PRIMARY KEY, gen_random_uuid() | メッセージID |
| channel_id | UUID | NOT NULL, FOREIGN KEY | チャンネルID |
| user_id | UUID | FOREIGN KEY | ユーザーID |
| parent_message_id | UUID | FOREIGN KEY | 返信先メッセージID（返信先がない場合はnull） |
| message_type | message_type_enum | NOT NULL | メッセージタイプ（通常、人狼、観戦、共有者、システム） |
| content | TEXT | NOT NULL | メッセージ内容 |
| created_at | TIMESTAMP | DEFAULT now() | 作成日時 |

#### 3.2.8 ゲームメッセージテーブル (game_messages)
| カラム名 | データ型 | 制約 | 説明 |
|---------|---------|------|------|
| id | UUID | PRIMARY KEY, gen_random_uuid() | メッセージID |
| game_id | UUID | NOT NULL, FOREIGN KEY | ゲームID |
| user_id | UUID | FOREIGN KEY | ユーザーID |
| parent_message_id | UUID | FOREIGN KEY | 返信先メッセージID（返信先がない場合はnull） |
| message_type | message_type_enum | NOT NULL | メッセージタイプ（通常、人狼、観戦、共有者、システム） |
| content | TEXT | NOT NULL | メッセージ内容 |
| created_at | TIMESTAMP | DEFAULT now() | 作成日時 |

#### 3.2.9 ユーザー役職別戦績テーブル (user_role_stats)
| カラム名 | データ型 | 制約 | 説明 |
|---------|---------|------|------|
| user_id | UUID | NOT NULL, FOREIGN KEY, COMPOSITE PK | ユーザーID |
| role | role_enum | NOT NULL, COMPOSITE PK | 役職 |
| total_games | INT | NOT NULL, DEFAULT 0 | 総ゲーム参加回数 |
| victories | INT | NOT NULL, DEFAULT 0 | 勝利回数 |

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
