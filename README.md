# ourpapers

PDF 上传后使用 PaddleOCR 识别文本，再用 DeepSeek 进行中文总结的 React 工具。

## 1. 安装依赖

```bash
npm install
```

## 2. 配置环境变量

复制 `.env.example`，并设置你自己的密钥（不要提交到仓库）：

- `PADDLE_OCR_TOKEN`
- `DEEPSEEK_API_KEY`

## 3. 启动后端 API

```bash
npm run server
```

默认端口 `8787`，提供：

- `POST /api/ocr`：上传 PDF 并轮询 OCR 结果
- `POST /api/summarize`：对 OCR 文本做 AI 总结

## 4. 启动前端

```bash
npm run dev
```

前端通过 Vite 代理调用 `/api/*`。
