/**
 * Groq Whisper Transcriber - Cloudflare Worker
 * 音声ファイルを Groq の Whisper API で文字起こしする Web アプリ
 */

interface Env {
  GROQ_API_KEY: string;
  AUTH_USER?: string;
  AUTH_PASSWORD?: string;
}

const GROQ_API_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // CORS ヘッダー
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };

    // OPTIONS リクエスト（プリフライト）
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    // Basic認証チェック（AUTH_USERとAUTH_PASSWORDが設定されている場合のみ）
    if (env.AUTH_USER && env.AUTH_PASSWORD) {
      const authResult = checkBasicAuth(request, env.AUTH_USER, env.AUTH_PASSWORD);
      if (authResult) {
        return authResult; // 認証失敗
      }
    }

    // ルーティング
    if (url.pathname === '/api/transcribe' && request.method === 'POST') {
      return handleTranscribe(request, env, corsHeaders);
    }

    // デフォルトは HTML UI を返す
    return new Response(getHTML(), {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        ...corsHeaders,
      },
    });
  },
};

/**
 * Basic認証チェック
 * 認証失敗時は Response を返し、成功時は null を返す
 */
function checkBasicAuth(
  request: Request,
  expectedUser: string,
  expectedPassword: string
): Response | null {
  const authHeader = request.headers.get('Authorization');

  if (!authHeader || !authHeader.startsWith('Basic ')) {
    return new Response('認証が必要です', {
      status: 401,
      headers: {
        'WWW-Authenticate': 'Basic realm="Groq Whisper Transcriber", charset="UTF-8"',
      },
    });
  }

  try {
    // "Basic " の後のBase64部分を取得
    const base64Credentials = authHeader.substring(6);
    const credentials = atob(base64Credentials);
    const [user, password] = credentials.split(':');

    if (user === expectedUser && password === expectedPassword) {
      return null; // 認証成功
    }
  } catch (error) {
    // Base64デコードエラーなど
  }

  return new Response('認証失敗', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Groq Whisper Transcriber", charset="UTF-8"',
    },
  });
}

/**
 * 文字起こし API エンドポイント
 */
async function handleTranscribe(
  request: Request,
  env: Env,
  corsHeaders: Record<string, string>
): Promise<Response> {
  try {
    // API キーの確認
    if (!env.GROQ_API_KEY) {
      return new Response(
        JSON.stringify({
          error: 'GROQ_API_KEY が設定されていません。環境変数を確認してください。',
        }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json', ...corsHeaders },
        }
      );
    }

    // FormData を取得
    const formData = await request.formData();
    const audioFile = formData.get('file');

    if (!audioFile || typeof audioFile === 'string') {
      return new Response(
        JSON.stringify({ error: 'ファイルが選択されていません' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json', ...corsHeaders },
        }
      );
    }

    // Groq API 用の FormData を作成
    const groqFormData = new FormData();
    groqFormData.append('file', audioFile);
    groqFormData.append('model', 'whisper-large-v3-turbo');
    groqFormData.append('language', 'ja'); // 日本語指定
    groqFormData.append('response_format', 'json');

    // Groq API にリクエスト
    const groqResponse = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.GROQ_API_KEY}`,
      },
      body: groqFormData,
    });

    if (!groqResponse.ok) {
      const errorText = await groqResponse.text();
      console.error('Groq API Error:', errorText);
      return new Response(
        JSON.stringify({
          error: `Groq API エラー: ${groqResponse.status} ${groqResponse.statusText}`,
          details: errorText,
        }),
        {
          status: groqResponse.status,
          headers: { 'Content-Type': 'application/json', ...corsHeaders },
        }
      );
    }

    // 成功レスポンスを返す
    const result = await groqResponse.json();
    return new Response(JSON.stringify(result), {
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  } catch (error) {
    console.error('Transcription error:', error);
    return new Response(
      JSON.stringify({
        error: '文字起こし中にエラーが発生しました',
        details: error instanceof Error ? error.message : String(error),
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      }
    );
  }
}

/**
 * HTML UI を返す関数
 */
function getHTML(): string {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Groq Whisper 文字起こし</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 20px;
    }

    .container {
      background: white;
      border-radius: 16px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
      max-width: 800px;
      width: 100%;
      padding: 40px;
    }

    h1 {
      color: #333;
      margin-bottom: 10px;
      font-size: 28px;
    }

    .subtitle {
      color: #666;
      margin-bottom: 30px;
      font-size: 14px;
    }

    .upload-area {
      border: 3px dashed #667eea;
      border-radius: 12px;
      padding: 60px 20px;
      text-align: center;
      transition: all 0.3s ease;
      cursor: pointer;
      background: #f8f9ff;
      margin-bottom: 20px;
    }

    .upload-area:hover,
    .upload-area.dragover {
      border-color: #764ba2;
      background: #f0f1ff;
      transform: scale(1.02);
    }

    .upload-icon {
      font-size: 48px;
      margin-bottom: 15px;
    }

    .upload-text {
      color: #667eea;
      font-size: 18px;
      font-weight: 600;
      margin-bottom: 10px;
    }

    .upload-subtext {
      color: #999;
      font-size: 14px;
    }

    #fileInput {
      display: none;
    }

    .file-info {
      background: #f8f9fa;
      padding: 15px;
      border-radius: 8px;
      margin-bottom: 20px;
      display: none;
    }

    .file-info.show {
      display: block;
    }

    .file-name {
      font-weight: 600;
      color: #333;
      margin-bottom: 5px;
    }

    .file-size {
      color: #666;
      font-size: 14px;
    }

    .btn {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      padding: 15px 40px;
      border-radius: 8px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      width: 100%;
      margin-bottom: 20px;
    }

    .btn:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 5px 15px rgba(102, 126, 234, 0.4);
    }

    .btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .loading {
      display: none;
      text-align: center;
      margin: 20px 0;
    }

    .loading.show {
      display: block;
    }

    .spinner {
      border: 4px solid #f3f3f3;
      border-top: 4px solid #667eea;
      border-radius: 50%;
      width: 40px;
      height: 40px;
      animation: spin 1s linear infinite;
      margin: 0 auto 10px;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    .result-area {
      margin-top: 30px;
      display: none;
    }

    .result-area.show {
      display: block;
    }

    .result-title {
      font-weight: 600;
      color: #333;
      margin-bottom: 10px;
      font-size: 18px;
    }

    .result-text {
      background: #f8f9fa;
      padding: 20px;
      border-radius: 8px;
      border-left: 4px solid #667eea;
      line-height: 1.8;
      color: #333;
      white-space: pre-wrap;
      word-wrap: break-word;
    }

    .error {
      background: #fee;
      border-left-color: #e53e3e;
      color: #c53030;
    }

    .copy-btn {
      background: #48bb78;
      margin-top: 10px;
      padding: 10px 20px;
      font-size: 14px;
    }

    .copy-btn:hover:not(:disabled) {
      box-shadow: 0 5px 15px rgba(72, 187, 120, 0.4);
    }

    @media (max-width: 600px) {
      .container {
        padding: 20px;
      }

      h1 {
        font-size: 24px;
      }

      .upload-area {
        padding: 40px 15px;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>🎙️ Groq Whisper 文字起こし</h1>
    <p class="subtitle">音声ファイルをアップロードしてテキストに変換</p>

    <div class="upload-area" id="uploadArea">
      <div class="upload-icon">📁</div>
      <div class="upload-text">クリックまたはドラッグ&ドロップ</div>
      <div class="upload-subtext">対応形式: MP3, WAV, M4A, OGG, FLAC, WebM など</div>
    </div>

    <input type="file" id="fileInput" accept="audio/*">

    <div class="file-info" id="fileInfo">
      <div class="file-name" id="fileName"></div>
      <div class="file-size" id="fileSize"></div>
    </div>

    <button class="btn" id="transcribeBtn" disabled>文字起こしを開始</button>

    <div class="loading" id="loading">
      <div class="spinner"></div>
      <div>文字起こし中...</div>
    </div>

    <div class="result-area" id="resultArea">
      <div class="result-title">文字起こし結果:</div>
      <div class="result-text" id="resultText"></div>
      <button class="btn copy-btn" id="copyBtn">📋 結果をコピー</button>
    </div>
  </div>

  <script>
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');
    const fileInfo = document.getElementById('fileInfo');
    const fileName = document.getElementById('fileName');
    const fileSize = document.getElementById('fileSize');
    const transcribeBtn = document.getElementById('transcribeBtn');
    const loading = document.getElementById('loading');
    const resultArea = document.getElementById('resultArea');
    const resultText = document.getElementById('resultText');
    const copyBtn = document.getElementById('copyBtn');

    let selectedFile = null;

    // アップロードエリアのクリックイベント
    uploadArea.addEventListener('click', () => {
      fileInput.click();
    });

    // ファイル選択イベント
    fileInput.addEventListener('change', (e) => {
      handleFile(e.target.files[0]);
    });

    // ドラッグ&ドロップ
    uploadArea.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadArea.classList.add('dragover');
    });

    uploadArea.addEventListener('dragleave', () => {
      uploadArea.classList.remove('dragover');
    });

    uploadArea.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadArea.classList.remove('dragover');
      handleFile(e.dataTransfer.files[0]);
    });

    // ファイル処理
    function handleFile(file) {
      if (!file) return;

      selectedFile = file;
      fileName.textContent = file.name;
      fileSize.textContent = formatFileSize(file.size);
      fileInfo.classList.add('show');
      transcribeBtn.disabled = false;
      resultArea.classList.remove('show');
    }

    // ファイルサイズをフォーマット
    function formatFileSize(bytes) {
      if (bytes === 0) return '0 Bytes';
      const k = 1024;
      const sizes = ['Bytes', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    }

    // 文字起こし実行
    transcribeBtn.addEventListener('click', async () => {
      if (!selectedFile) return;

      transcribeBtn.disabled = true;
      loading.classList.add('show');
      resultArea.classList.remove('show');

      try {
        const formData = new FormData();
        formData.append('file', selectedFile);

        const response = await fetch('/api/transcribe', {
          method: 'POST',
          body: formData,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || '文字起こしに失敗しました');
        }

        // 成功時
        resultText.textContent = data.text || '(テキストが取得できませんでした)';
        resultText.classList.remove('error');
        resultArea.classList.add('show');
      } catch (error) {
        // エラー時
        resultText.textContent = 'エラー: ' + error.message;
        resultText.classList.add('error');
        resultArea.classList.add('show');
      } finally {
        loading.classList.remove('show');
        transcribeBtn.disabled = false;
      }
    });

    // コピー機能
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(resultText.textContent);
        const originalText = copyBtn.textContent;
        copyBtn.textContent = '✓ コピーしました！';
        setTimeout(() => {
          copyBtn.textContent = originalText;
        }, 2000);
      } catch (error) {
        alert('コピーに失敗しました');
      }
    });
  </script>
</body>
</html>`;
}
