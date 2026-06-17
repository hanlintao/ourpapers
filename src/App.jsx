import { useState } from 'react'
import './App.css'

function App() {
  const [file, setFile] = useState(null)
  const [ocrText, setOcrText] = useState('')
  const [summary, setSummary] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleOcr() {
    if (!file) {
      setError('请先选择PDF文件')
      return
    }

    setLoading(true)
    setError('')
    setSummary('')

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/ocr', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error ?? 'OCR识别失败')
      }

      setOcrText(data.text)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleSummary() {
    if (!ocrText.trim()) {
      setError('请先完成OCR识别')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: ocrText }),
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error ?? 'AI总结失败')
      }

      setSummary(data.summary)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="container">
      <h1>PDF OCR + AI 总结工具</h1>

      <label className="upload-label" htmlFor="pdf-input">
        上传 PDF
      </label>
      <input
        id="pdf-input"
        type="file"
        accept="application/pdf"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />

      <div className="actions">
        <button type="button" onClick={handleOcr} disabled={loading}>
          {loading ? '处理中...' : '1. OCR识别'}
        </button>
        <button type="button" onClick={handleSummary} disabled={loading || !ocrText}>
          {loading ? '处理中...' : '2. AI总结'}
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      <section>
        <h2>OCR 文本</h2>
        <textarea readOnly value={ocrText} placeholder="OCR结果会显示在这里" rows={10} />
      </section>

      <section>
        <h2>AI 总结</h2>
        <textarea readOnly value={summary} placeholder="总结结果会显示在这里" rows={10} />
      </section>
    </main>
  )
}

export default App
