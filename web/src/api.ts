const API_BASE = 'http://localhost:53000/api'
const WS_URL = 'ws://localhost:53000/ws'
// Vite proxy 経由でアクセス（同一オリジン）
const CADQUERY_API = '/api/cadquery'

export interface Session {
  id: string
  name: string
  working_directory: string
  status: string
  pid: number | null
}

export interface Message {
  id: number
  session_id: string
  type: string
  subtype: string | null
  content: string
  created_at: string
}

// セッション作成
export async function createSession(name: string): Promise<Session> {
  const res = await fetch(`${API_BASE}/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name,
      workingDirectory: '/Volumes/Develop-SSD/repos/cad-flow',
    }),
  })
  if (!res.ok) throw new Error('Failed to create session')
  return res.json()
}

// メッセージ送信
export async function sendMessage(sessionId: string, content: string): Promise<void> {
  const res = await fetch(`${API_BASE}/sessions/${sessionId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  })
  if (!res.ok) throw new Error('Failed to send message')
}

// メッセージ取得
export async function getMessages(sessionId: string, limit = 10): Promise<Message[]> {
  const res = await fetch(`${API_BASE}/sessions/${sessionId}/messages?recent=true&limit=${limit}`)
  if (!res.ok) throw new Error('Failed to get messages')
  return res.json()
}

// WebSocket 接続
export function connectWebSocket(
  sessionId: string,
  onMessage: (data: unknown) => void
): WebSocket {
  const ws = new WebSocket(WS_URL)

  ws.onopen = () => {
    // セッションを購読
    ws.send(JSON.stringify({ type: 'subscribe', sessionId }))
  }

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data)
      onMessage(data)
    } catch (e) {
      console.error('Failed to parse WebSocket message', e)
    }
  }

  ws.onerror = (error) => {
    console.error('WebSocket error', error)
  }

  return ws
}

// CadQuery コード生成プロンプト
export function buildCadQueryPrompt(userInput: string): string {
  return `以下の要件で CadQuery の Python コードを生成してください。

要件: ${userInput}

出力形式:
1. まず設計概要を日本語で説明してください（【設計概要】で始める）
2. その後、CadQuery の Python コードを出力してください（\`\`\`python で囲む）
3. コードには STEP ファイル出力の処理を含めてください

重要な制約（必ず守ること）:
- revolve() は使用禁止（BRep_API エラーの原因になる）
- sweep() は単純なパスのみ使用（複雑なパスは失敗する）
- タイヤやホイールは cylinder() で簡略化して表現
- パイプ形状は cylinder() を使用
- トーラス形状が必要な場合は、cylinder の組み合わせで近似
- 複雑な形状は box(), cylinder(), fillet(), chamfer() の組み合わせで作成
- union() は最大3-4個のオブジェクトまで、段階的に結合する

推奨パターン:
- ホイール: cylinder() でディスク形状
- フレーム: box() または cylinder() を translate() で配置
- 曲面: fillet() で角を丸める

注意:
- CadQuery のベストプラクティスに従ってください
- 寸法が指定されていない場合は適切なデフォルト値を使用してください
- コメントは日本語で記述してください
- シンプルで確実に動作するコードを優先してください`
}

// レスポンスからコードを抽出
export function extractCodeFromResponse(content: string): {
  designSummary: string
  cadQueryCode: string
} {
  // 設計概要を抽出
  const summaryMatch = content.match(/【設計概要】([\s\S]*?)(?=```|$)/)
  const designSummary = summaryMatch ? summaryMatch[1].trim() : ''

  // Python コードを抽出
  const codeMatch = content.match(/```python\n([\s\S]*?)```/)
  const cadQueryCode = codeMatch ? codeMatch[1].trim() : ''

  return { designSummary, cadQueryCode }
}

// CadQuery コードを実行して STEP ファイルを生成
export interface ExecuteResult {
  success: boolean
  filename?: string
  url?: string
  error?: string
}

export async function executeCadQuery(code: string): Promise<ExecuteResult> {
  const res = await fetch(`${CADQUERY_API}/execute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  })

  const data = await res.json()

  if (!res.ok) {
    return { success: false, error: data.error || 'Execution failed' }
  }

  return {
    success: true,
    filename: data.filename,
    // プロキシ経由の URL を返す（同一オリジン）
    url: data.url,
  }
}
