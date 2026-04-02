import { useState, useRef, useEffect } from 'react'
import './App.css'
import {
  createSession,
  sendMessage,
  connectWebSocket,
  buildCadQueryPrompt,
  extractCodeFromResponse,
  executeCadQuery,
} from './api'

type FlowState = 'input' | 'generating' | 'executing' | 'done'

function App() {
  const [prompt, setPrompt] = useState('')
  const [designSummary, setDesignSummary] = useState('')
  const [cadQueryCode, setCadQueryCode] = useState('')
  const [rawResponse, setRawResponse] = useState('')
  const [stepFileUrl, setStepFileUrl] = useState<string | null>(null)
  const [flowState, setFlowState] = useState<FlowState>('input')
  const [error, setError] = useState<string | null>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const sessionIdRef = useRef<string | null>(null)

  // WebSocket クリーンアップ
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close()
      }
    }
  }, [])

  const handleExecute = async (code: string) => {
    setFlowState('executing')
    setError(null)

    try {
      const result = await executeCadQuery(code)
      if (result.success && result.url) {
        setStepFileUrl(result.url)
        setFlowState('done')
      } else {
        setError(result.error || 'STEP ファイルの生成に失敗しました')
        setFlowState('done')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'STEP ファイルの生成に失敗しました')
      setFlowState('done')
    }
  }

  const handleGenerate = async () => {
    if (!prompt.trim()) return

    setError(null)
    setFlowState('generating')
    setDesignSummary('')
    setCadQueryCode('')
    setRawResponse('')
    setStepFileUrl(null)

    try {
      // セッション作成
      const session = await createSession(`CadQuery - ${Date.now()}`)
      sessionIdRef.current = session.id

      // WebSocket 接続
      wsRef.current = connectWebSocket(session.id, (data: unknown) => {
        const msg = data as { type: string; sessionId?: string; data?: unknown }

        if (msg.type === 'session:output' && msg.sessionId === session.id) {
          const output = msg.data as { type: string; subtype?: string; content?: unknown; message?: unknown }

          // assistant メッセージからテキストを抽出
          if (output.type === 'assistant' && output.message) {
            const message = output.message as { content?: Array<{ type: string; text?: string }> }
            if (message.content) {
              const textContent = message.content
                .filter((c) => c.type === 'text')
                .map((c) => c.text || '')
                .join('')

              setRawResponse((prev) => prev + textContent)

              // リアルタイムで設計概要とコードを抽出
              setRawResponse((current) => {
                const { designSummary: ds, cadQueryCode: code } = extractCodeFromResponse(current + textContent)
                if (ds) setDesignSummary(ds)
                if (code) setCadQueryCode(code)
                return current
              })
            }
          }

          // result メッセージで完了
          if (output.type === 'result' && output.subtype === 'success') {
            const result = output as { result?: string }
            if (result.result) {
              const { designSummary: ds, cadQueryCode: code } = extractCodeFromResponse(result.result)
              setDesignSummary(ds || '（設計概要を抽出できませんでした）')
              setCadQueryCode(code || '（コードを抽出できませんでした）')

              // コードが生成されたら自動で STEP 生成を実行
              if (code) {
                handleExecute(code)
              } else {
                setFlowState('done')
              }
            } else {
              setFlowState('done')
            }

            // WebSocket 切断
            if (wsRef.current) {
              wsRef.current.close()
              wsRef.current = null
            }
          }
        }
      })

      // メッセージ送信
      const fullPrompt = buildCadQueryPrompt(prompt)
      await sendMessage(session.id, fullPrompt)
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成に失敗しました')
      setFlowState('input')
      if (wsRef.current) {
        wsRef.current.close()
        wsRef.current = null
      }
    }
  }

  const handleReset = () => {
    setPrompt('')
    setDesignSummary('')
    setCadQueryCode('')
    setRawResponse('')
    setStepFileUrl(null)
    setFlowState('input')
    setError(null)
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
  }

  // Online 3D Viewer の埋め込み URL を生成
  const viewerUrl = stepFileUrl
    ? `http://localhost:8080/website/#model=${encodeURIComponent(stepFileUrl)}`
    : null

  return (
    <div className="app">
      <header className="header">
        <h1>CAD Flow</h1>
        <p>自然言語から 3D CAD モデルを生成</p>
      </header>

      <main className="main">
        {/* 入力エリア */}
        <section className="section input-section">
          <h2>1. 作りたいものを説明</h2>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="例: ネジ穴付きのL字ブラケット、厚さ5mm、高さ50mm"
            rows={4}
            disabled={flowState !== 'input'}
          />
          <div className="button-group">
            <button
              onClick={handleGenerate}
              disabled={!prompt.trim() || flowState !== 'input'}
              className="primary"
            >
              生成開始
            </button>
            {flowState !== 'input' && (
              <button onClick={handleReset} className="secondary">
                リセット
              </button>
            )}
          </div>
          {error && <p className="error">{error}</p>}
        </section>

        {/* 設計概要 */}
        <section className="section">
          <h2>
            2. 設計概要
            {flowState === 'generating' && !designSummary && (
              <span className="loading"> 生成中...</span>
            )}
          </h2>
          <pre className="code-block">
            {designSummary || '（自然言語から設計概要を生成します）'}
          </pre>
        </section>

        {/* CadQuery コード */}
        <section className="section">
          <h2>
            3. CadQuery コード
            {flowState === 'generating' && !cadQueryCode && designSummary && (
              <span className="loading"> 生成中...</span>
            )}
          </h2>
          <pre className="code-block">
            {cadQueryCode || '（設計概要から CadQuery コードを生成します）'}
          </pre>
        </section>

        {/* 3D ビューア & STEP ダウンロード */}
        <section className="section">
          <h2>
            4. 3D プレビュー
            {flowState === 'executing' && (
              <span className="loading"> STEP 生成中...</span>
            )}
          </h2>
          {stepFileUrl ? (
            <div className="viewer-section">
              <div className="viewer-container">
                <iframe
                  src={viewerUrl || ''}
                  title="3D Viewer"
                  className="viewer-iframe"
                />
              </div>
              <div className="button-row">
                <a href={stepFileUrl} download className="download-button">
                  STEP ダウンロード
                </a>
                <a
                  href={viewerUrl || ''}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="view-button"
                >
                  新規タブで開く
                </a>
              </div>
            </div>
          ) : flowState === 'done' && cadQueryCode && !error ? (
            <div className="step-output">
              <p className="hint">STEP ファイルの生成に失敗しました</p>
              <button
                onClick={() => handleExecute(cadQueryCode)}
                className="primary"
              >
                再試行
              </button>
            </div>
          ) : (
            <p className="placeholder">
              （CadQuery を実行して 3D モデルを表示します）
            </p>
          )}
        </section>
      </main>
    </div>
  )
}

export default App
