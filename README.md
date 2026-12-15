# 概要

授業で制作した「ソートアルゴリズム紹介」サイトのコンテンツを管理するCMSです。各アルゴリズムの説明・Pythonコード・可視化用の初期データを登録し、フロントエンドへREST APIで提供します。

Strapi 5.32、TypeScript、PostgreSQLを使用しています。`better-sqlite3`も依存関係にありますが、現在の`config/database.ts`はPostgreSQLを使用する構成です。

## 関連リポジトリと全体構成

| リポジトリ | 役割 | ローカルURL |
| --- | --- | --- |
| [explain-sort-nextjs](https://github.com/negisosu/explain-sort-nextjs) | 解説・コード・ソート過程を表示するフロントエンド | http://localhost:3000 |
| [explain-sort-strapi](https://github.com/negisosu/explain-sort-strapi) | 解説や表示用データを管理するCMS | http://localhost:1337/admin |
| [explain-sort-api](https://github.com/negisosu/explain-sort-api) | ソート結果と途中経過を返すAPI | http://localhost:8787 |

```mermaid
flowchart LR
    Browser[ブラウザ] --> Next[Next.js]
    Next -->|解説・コードを取得| CMS[Strapi]
    CMS --> DB[(PostgreSQL)]
    Next -->|配列を送信・途中経過を取得| API[FastAPI / Python Workers]
```

全体をローカルで動かす場合は、PostgreSQL → Strapi → ソートAPI → Next.jsの順に準備します。各サーバーは別のターミナルで起動してください。

# 環境構築

## 1. 必要なもの・依存関係

- Node.js 22系とnpm（`package.json`のNode.js指定は20〜24系）
- PostgreSQL（下記はDockerでPostgreSQL 15を起動する例）
- Docker（下記のDB起動例を使う場合）

```bash
ghq get github.com/negisosu/explain-sort-strapi
cd "$(ghq root)/github.com/negisosu/explain-sort-strapi"
npm ci
```

## 2. PostgreSQLの準備

既存のPostgreSQLを使う場合は、このCMS専用のデータベースと接続ユーザーを用意してください。新しくローカルDBを起動する場合は、以下を使用できます。

```bash
docker run --name explain-sort-postgres \
  -e POSTGRES_DB=explain_sort \
  -e POSTGRES_USER=explain_sort \
  -e POSTGRES_PASSWORD=local_password \
  -p 5432:5432 \
  -v explain-sort-postgres-data:/var/lib/postgresql/data \
  -d postgres:15

docker exec explain-sort-postgres pg_isready -U explain_sort -d explain_sort
```

`accepting connections`が出るまで待ってからCMSを起動します。このパスワードはローカル用の例です。既に5432ポートを使用している場合は、公開ポートと次の`DATABASE_URL`を合わせて変更してください。

停止は`docker stop explain-sort-postgres`、次回の起動は`docker start explain-sort-postgres`です。データは名前付きボリュームに保存されます。

## 3. 環境変数

```bash
cp .env.example .env
```

`.env`のサンプル値を編集し、データベース設定を追加します。

```dotenv
HOST=0.0.0.0
PORT=1337
APP_KEYS=生成したキー1,生成したキー2
API_TOKEN_SALT=生成した値
ADMIN_JWT_SECRET=生成した値
TRANSFER_TOKEN_SALT=生成した値
JWT_SECRET=生成した値
ENCRYPTION_KEY=生成した値
DATABASE_URL=postgresql://explain_sort:local_password@localhost:5432/explain_sort
DATABASE_SSL=false
```

秘密値は以下で生成できます。各項目に別の値を設定し、`APP_KEYS`は2つの値をカンマで区切ります。

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

`DATABASE_SSL`の既定値は`true`です。上記のローカルDBでは`false`にし、外部DBでは接続先の要件に合わせます。`.env`や発行したAPIトークンはコミットしないでください。

## 4. CMSの起動・コンテンツ登録

```bash
npm run develop
```

1. http://localhost:1337/admin を開き、初回は管理者アカウントを作成します。
2. Content Managerから`Page-contents`を選び、コンテンツを登録・保存します。
3. Settings → API Tokensからトークンを作成します。Customで`page-content`の`find`を許可するか、Read-onlyを使用します。
4. 発行した値をフロントエンドの`STRAPI_TOKEN`に設定します。

管理者アカウント、APIトークン、記事データはGitに含まれません。初回は手動で作成してください。コレクションは`draftAndPublish: false`のため、記事の公開操作は不要です。

### コンテンツの項目

| 項目 | 内容・入力例 |
| --- | --- |
| `title` | アルゴリズム名。例：バブルソート。 |
| `body1` | Markdown形式の説明文。 |
| `api_endpoint` | ソートAPIのパス。例：`/bubble`。 |
| `postman_response` | ソートAPIのレスポンスをJSONで登録。下記参照。 |
| `code` | 表示するPythonコード。 |

`postman_response`の入力例です。`steps`の各要素は、途中経過の配列です。

```json
{
  "initialArray": [3, 1, 2],
  "sortedArray": [1, 2, 3],
  "steps": [[3, 1, 2], [1, 3, 2], [1, 2, 3]]
}
```

フロントエンドは`api_endpoint`と`postman_response`がある記事に可視化UIを表示します。両方を登録し、`initialArray`と`steps`には空でない配列を用意してください。

### APIの確認

`YOUR_STRAPI_TOKEN`を発行済みの値に置き換えて実行します。

```bash
curl http://localhost:1337/api/page-contents \
  -H 'Authorization: Bearer YOUR_STRAPI_TOKEN'
```

`data`配列に登録したコンテンツが入れば取得できています。401・403の場合はトークンと権限を確認します。

## 開発コマンド・ファイル構成

| コマンド・パス | 用途 |
| --- | --- |
| `npm run develop` / `npm run dev` | 自動リロード付きの開発サーバー。 |
| `npm run build` | 管理画面などを本番用にビルド。 |
| `npm start` | ビルド後の本番サーバーを起動。 |
| `config/database.ts` | PostgreSQLへの接続・SSL・接続プール設定。 |
| `config/admin.ts` | 管理画面・トークン関連の秘密値。 |
| `src/api/page-content/` | コンテンツのスキーマ・REST API。 |
| `specification.json` | 保存されたStrapi API仕様。 |

APIの変更に合わせて仕様ファイルを更新し、必要に応じてフロント側の型も再生成してください。ソート処理自体はこのCMSではなく、関連リポジトリの`explain-sort-api`が担当します。
