const OPTIONAL_PAYLOAD = {
  useDocOrientationClassify: false,
  useDocUnwarping: false,
  useChartRecognition: false,
}

export function parseJsonlToText(jsonlText) {
  return jsonlText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .flatMap((line) => {
      const parsed = JSON.parse(line)
      const results = parsed?.result?.layoutParsingResults ?? []
      return results
        .map((item) => item?.markdown?.text?.trim())
        .filter(Boolean)
    })
    .join('\n\n')
}

export async function runPaddleOCR({ fileBuffer, fileName, token }) {
  const jobUrl = 'https://paddleocr.aistudio-app.com/api/v2/ocr/jobs'

  const data = new FormData()
  data.append('model', 'PaddleOCR-VL-1.6')
  data.append('optionalPayload', JSON.stringify(OPTIONAL_PAYLOAD))
  data.append('file', new Blob([fileBuffer]), fileName)

  const jobResponse = await fetch(jobUrl, {
    method: 'POST',
    headers: { Authorization: `bearer ${token}` },
    body: data,
  })

  if (!jobResponse.ok) {
    throw new Error(`OCR submit failed (${jobResponse.status}): ${await jobResponse.text()}`)
  }

  const jobJson = await jobResponse.json()
  const jobId = jobJson?.data?.jobId
  if (!jobId) {
    throw new Error('OCR submit failed: missing jobId')
  }

  for (let i = 0; i < 120; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 5000))

    const resultResponse = await fetch(`${jobUrl}/${jobId}`, {
      headers: { Authorization: `bearer ${token}` },
    })

    if (!resultResponse.ok) {
      throw new Error(`OCR polling failed (${resultResponse.status})`)
    }

    const resultJson = await resultResponse.json()
    const state = resultJson?.data?.state

    if (state === 'done') {
      const jsonUrl = resultJson?.data?.resultUrl?.jsonUrl
      if (!jsonUrl) {
        throw new Error('OCR done but missing jsonUrl')
      }

      const jsonlResponse = await fetch(jsonUrl)
      if (!jsonlResponse.ok) {
        throw new Error(`OCR result download failed (${jsonlResponse.status})`)
      }

      const jsonlText = await jsonlResponse.text()
      return {
        jobId,
        text: parseJsonlToText(jsonlText),
      }
    }

    if (state === 'failed') {
      const message = resultJson?.data?.errorMsg ?? 'Unknown OCR failure'
      throw new Error(`OCR job failed: ${message}`)
    }
  }

  throw new Error('OCR polling timed out')
}
