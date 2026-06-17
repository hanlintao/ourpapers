import test from 'node:test'
import assert from 'node:assert/strict'
import { parseJsonlToText } from './ocr.js'

test('parseJsonlToText extracts markdown text from OCR jsonl', () => {
  const jsonl = [
    JSON.stringify({
      result: {
        layoutParsingResults: [
          { markdown: { text: '第一页内容' } },
          { markdown: { text: '第二段内容' } },
        ],
      },
    }),
    JSON.stringify({
      result: {
        layoutParsingResults: [{ markdown: { text: '第二页内容' } }],
      },
    }),
  ].join('\n')

  assert.equal(parseJsonlToText(jsonl), '第一页内容\n\n第二段内容\n\n第二页内容')
})

test('parseJsonlToText ignores empty lines and missing markdown', () => {
  const jsonl = [
    '',
    JSON.stringify({ result: { layoutParsingResults: [{}] } }),
    JSON.stringify({ result: { layoutParsingResults: [{ markdown: { text: 'A' } }] } }),
    '',
  ].join('\n')

  assert.equal(parseJsonlToText(jsonl), 'A')
})
