# 🎙️ Groq Whisper 文字起こし Web アプリ

Groq の Whisper API を使った音声認識 Web アプリケーションです。Cloudflare Workers でサーバーレスにホスティングされます。

## ✨ 特徴

- 🎯 **シンプル**: ファイルをアップロードするだけで文字起こし
- ⚡ **高速**: Groq の Whisper Large V3 Turbo モデルを使用
- 🌐 **サーバーレス**: Cloudflare Workers で低コスト運用
- 🇯🇵 **日本語対応**: 日本語音声の文字起こしに最適化
- 📱 **レスポンシブ**: スマートフォンでも快適に使用可能
- 🔐 **アクセス制限**: Basic認証でプライベート利用可能

## 🚀 クイックスタート

### 1. 依存関係のインストール

```bash
npm install
```

### 2. Groq API キーの取得

1. [Groq Console](https://console.groq.com/) にアクセス
2. アカウントを作成またはログイン
3. 左メニューから「API Keys」を選択
4. 「Create API Key」をクリック
5. キー名を入力（例: "whisper-worker"）
6. 生成されたキーをコピー

### 3. 環境変数の設定

`.dev.vars.example` をコピーして `.dev.vars` を作成し、API キーを設定します。

```bash
cp .dev.vars.example .dev.vars
```

`.dev.vars` ファイルを編集して、実際の API キーを記入:

```
GROQ_API_KEY=gsk_your_actual_api_key_here
```

**注意**: `.dev.vars` ファイルは `.gitignore` に含まれているため、Git にコミットされません。

### 4. ローカルで開発サーバーを起動

```bash
npm run dev
```

ブラウザで `http://localhost:8787` を開いて、音声ファイルをアップロードしてテストできます。

## 📦 本番環境へのデプロイ

### 1. Cloudflare にログイン

初回のみ、Cloudflare アカウントにログインします。

```bash
npx wrangler login
```

ブラウザが開くので、Cloudflare アカウントでログインして認証を完了させてください。

### 2. 本番環境に API キーを設定（Cloudflare シークレット）

**Cloudflare のシークレット管理機能を使って、セキュアに API キーを保存します。**

```bash
# または npm run secret:put
npx wrangler secret put GROQ_API_KEY
```

プロンプトが表示されるので、Groq API キーを入力してください。このキーは暗号化されて Cloudflare に保存され、Worker からのみアクセスできます。

### 3. Basic認証の設定（本番環境・オプション）

**アプリを保護したい場合は、ユーザー名とパスワードを設定します。**

```bash
# 認証用ユーザー名を設定
npx wrangler secret put AUTH_USER
# 例: admin

# 認証用パスワードを設定
npx wrangler secret put AUTH_PASSWORD
# 強力なパスワードを設定してください
```

**注意**: `AUTH_USER` と `AUTH_PASSWORD` を設定しない場合、認証なしで誰でもアクセスできます。

### 4. デプロイ

```bash
npm run deploy
```

デプロイが完了すると、Worker の URL が表示されます。

```
Published groq-whisper-transcriber
  https://groq-whisper-transcriber.your-subdomain.workers.dev
```

この URL をブラウザで開いて、本番環境で動作確認できます。

**Basic認証を設定した場合**、ブラウザでユーザー名とパスワードの入力が求められます。

## 🎵 対応している音声フォーマット

- MP3
- WAV
- M4A
- OGG
- FLAC
- WebM
- その他、Whisper API が対応する形式

**ファイルサイズ上限**: 約 25MB（Groq API の制限）

## 🛠️ 技術スタック

- **ランタイム**: Cloudflare Workers
- **言語**: TypeScript
- **音声認識**: Groq Whisper Large V3 Turbo
- **デプロイツール**: Wrangler

## 📝 プロジェクト構成

```
groq-whisper/
├── src/
│   └── index.ts          # メインの Worker コード
├── wrangler.toml          # Cloudflare Workers 設定
├── package.json           # 依存関係
├── package-lock.json      # 依存関係のロックファイル（自動生成）
├── tsconfig.json          # TypeScript 設定
├── .gitignore             # Git 除外設定
├── .dev.vars.example      # 環境変数のサンプル
├── LICENSE                # MITライセンス
└── README.md              # このファイル
```

## 🔧 開発者向け情報

### ローカル開発

開発サーバーを起動すると、ファイルの変更を監視して自動的にリロードされます。

```bash
# .dev.vars ファイルに API キーを設定してから起動
npm run dev
```

### TypeScript の型チェック

TypeScript のコンパイルエラーをチェック:

```bash
npx tsc --noEmit
```

### デプロイ前の確認

デプロイする前に、ローカル環境でテストすることを推奨します。

1. `.dev.vars` ファイルに正しい API キーが設定されているか確認
2. `npm run dev` でローカルサーバーを起動
3. 実際の音声ファイルでテスト
4. エラーがないことを確認してからデプロイ

### 本番環境の環境変数を更新

API キーを変更する場合:

```bash
npx wrangler secret put GROQ_API_KEY
```

現在設定されているシークレットを確認:

```bash
npx wrangler secret list
```

## 🔐 セキュリティ

- **API キーの保護**: 環境変数として渡すため、ファイルシステムに保存されません
- **本番環境のシークレット**: `wrangler secret` コマンドで暗号化されて Cloudflare に保存されます
- **Git リポジトリ**: API キーは絶対にコミットされません（`.gitignore` で除外）
- **Basic認証**: `AUTH_USER` と `AUTH_PASSWORD` を設定することで、アクセスを制限できます
- **認証なし運用**: 認証環境変数を設定しない場合は、誰でもアクセス可能（ローカル開発向け）
- **CORS**: すべてのオリジンからのアクセスを許可していますが、必要に応じて制限できます

## ❓ トラブルシューティング

### "GROQ_API_KEY が設定されていません" エラー

- ローカル環境: `.dev.vars` ファイルが存在し、正しい API キーが設定されているか確認
- 本番環境: `npx wrangler secret put GROQ_API_KEY` で API キーを設定

### "401 Unauthorized" エラー

API キーが無効または期限切れです。Groq Console で新しいキーを生成して再設定してください。

### ファイルアップロードエラー

- ファイルサイズが 25MB を超えていないか確認
- 対応している音声フォーマットかチェック

### デプロイエラー

- `npx wrangler login` でログインしているか確認
- `wrangler.toml` の `name` が一意であることを確認（他のユーザーが使っている名前は使えません）

## 📄 ライセンス

MIT

## 🤝 コントリビューション

Issue や Pull Request を歓迎します！

## 🔗 関連リンク

- [Groq API Documentation](https://console.groq.com/docs)
- [Cloudflare Workers Documentation](https://developers.cloudflare.com/workers/)
- [Wrangler CLI Documentation](https://developers.cloudflare.com/workers/wrangler/)
