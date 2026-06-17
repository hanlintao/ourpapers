import express from 'express'
import multer from 'multer'
import { runPaddleOCR } from './ocr.js'

const app = express()
const upload = multer({
  limits: { fileSize: 25 * 1024 * 1024 },
})

app.use(express.json({ limit: '2mb' }))

app.post('/api/ocr', upload.single('file'), async (req, res) => {
  const token = process.env.PADDLE_OCR_TOKEN
  if (!token) {
    return res.status(500).json({ error: 'Missing PADDLE_OCR_TOKEN' })
  }

  if (!req.file) {
    return res.status(400).json({ error: 'Please upload a PDF file' })
  }

  if (req.file.mimetype !== 'application/pdf') {
    return res.status(400).json({ error: 'Only PDF files are supported' })
  }

  try {
    const result = await runPaddleOCR({
      fileBuffer: req.file.buffer,
      fileName: req.file.originalname,
      token,
    })

    return res.json(result)
  } catch (error) {
    return res.status(502).json({ error: error.message })
  }
})

app.post('/api/summarize', async (req, res) => {
  const apiKey = process.env.DEEPSEEK_API_KEY
  if (!apiKey) {
    return res.status(500).json({ error: 'Missing DEEPSEEK_API_KEY' })
  }

  const text = req.body?.text?.trim()
  if (!text) {
    return res.status(400).json({ error: 'No OCR text to summarize' })
  }

  try {
    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          {
            role: 'system',
            content: '你是一个专业论文助手，请输出简洁、结构化的中文总结。',
          },
          {
            role: 'user',
            content: `请总结以下OCR识别内容，包含：\n1) 主题\n2) 核心观点\n3) 关键方法/实验\n4) 结论\n\n${text}`,
          },
        ],
        temperature: 0.2,
      }),
    })

    if (!response.ok) {
      throw new Error(`DeepSeek request failed (${response.status}): ${await response.text()}`)
    }

    const data = await response.json()
    const summary = data?.choices?.[0]?.message?.content?.trim()

    if (!summary) {
      throw new Error('DeepSeek response did not include a summary')
    }

    return res.json({ summary })
  } catch (error) {
    return res.status(502).json({ error: error.message })
  }
})

const port = Number(process.env.PORT ?? 8787)
app.listen(port, () => {
  console.log(`API server listening on http://localhost:${port}`)
})
