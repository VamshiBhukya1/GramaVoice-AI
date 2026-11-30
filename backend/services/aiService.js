import { GoogleGenAI } from '@google/genai'
import { AppError } from '../middleware/errors.js'

const DEFAULT_MODEL = 'gemini-3.5-flash-lite'
const TIMEOUT_MS = 60_000

// A daily quota error will not recover through immediate retries. Latch quota
// exhaustion per provider until the next UTC day so every route shares the guard.
const quotaBlockedUntil = new Map()
export function isProviderQuotaBlocked(provider = process.env.AI_PROVIDER || 'gemini') {
  const until = quotaBlockedUntil.get(provider) || 0
  if (Date.now() >= until) { quotaBlockedUntil.delete(provider); return false }
  return true
}
export function resetProviderQuotaBlock(provider = process.env.AI_PROVIDER || 'gemini') { quotaBlockedUntil.delete(provider) }
function markQuotaExhausted(provider) {
  const tomorrow = new Date(); tomorrow.setUTCHours(24, 0, 0, 0)
  quotaBlockedUntil.set(provider, tomorrow.getTime())
}

function isQuotaError(error) {
  const visited = new Set()
  const inspect = (value, depth = 0) => {
    if (typeof value === 'string') return /RESOURCE_EXHAUSTED/i.test(value)
    if (!value || typeof value !== 'object' || depth > 4 || visited.has(value)) return false
    visited.add(value)
    if (value.status === 429 || value.statusCode === 429) return true
    return ['code', 'message', 'error', 'details', 'response', 'cause'].some(key => inspect(value[key], depth + 1))
  }
  return inspect(error)
}

async function openAICompatible({ apiKey, model, baseUrl, systemInstruction, prompt, schema, maxOutputTokens }) {
  const response = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, temperature: 0.2, max_tokens: maxOutputTokens, response_format: { type: 'json_object' }, messages: [
      { role: 'system', content: `${systemInstruction}\nReturn JSON matching this schema: ${JSON.stringify(schema)}` }, { role: 'user', content: prompt },
    ] }), signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) { const error = new Error(`AI provider returned HTTP ${response.status}`); error.status = response.status; throw error }
  const data = await response.json()
  const content = data?.choices?.[0]?.message?.content
  if (typeof content !== 'string' || !content.trim()) throw new Error('AI provider returned an empty response')
  return JSON.parse(content)
}

export function createAIService({ apiKey, model, clientFactory, provider = process.env.AI_PROVIDER || 'gemini', baseUrl = process.env.AI_BASE_URL || 'https://api.openai.com/v1' } = {}) {
  apiKey ??= provider === 'gemini' ? process.env.GEMINI_API_KEY : process.env.AI_API_KEY
  model ??= provider === 'gemini' ? process.env.AI_MODEL || DEFAULT_MODEL : process.env.AI_MODEL || 'gpt-4o-mini'
  let client
  return async function generateStructured({ systemInstruction, prompt, schema, media, maxOutputTokens = 1400 }) {
    if (!apiKey) throw new AppError(503, 'AI_NOT_CONFIGURED', 'AI assistance is not configured yet. Please try again later or contact the project administrator.')
    if (isProviderQuotaBlocked(provider)) throw new AppError(429, 'AI_QUOTA_EXCEEDED', 'AI is temporarily unavailable because its daily request quota has been reached. Your work is saved. Choose Demo Mode or try Live AI again tomorrow.')
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{2,80}$/.test(model)) throw new AppError(500, 'AI_MODEL_CONFIG', 'The AI model configuration is invalid.')
    try {
      if (provider !== 'gemini') {
        if (media) throw new AppError(501, 'AI_PROVIDER_MEDIA_UNSUPPORTED', 'The configured alternative AI provider does not support document images yet. Use Demo Mode or paste the document text.')
        return await openAICompatible({ apiKey, model, baseUrl, systemInstruction, prompt, schema, maxOutputTokens })
      }
      client ??= clientFactory ? clientFactory(apiKey) : new GoogleGenAI({ apiKey, httpOptions: { timeout: TIMEOUT_MS } })
      const response = await client.models.generateContent({
        model,
        contents: media ? [{ role: 'user', parts: [{ text: prompt }, { inlineData: { mimeType: media.mimeType, data: media.dataBase64 } }] }] : prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseJsonSchema: schema,
          maxOutputTokens,
        },
      })
      if (typeof response.text !== 'string' || !response.text.trim()) throw new AppError(502, 'AI_INVALID_RESPONSE', 'The assistant returned an empty response. Please try again.')
      try { return JSON.parse(response.text) }
      catch { throw new AppError(502, 'AI_INVALID_RESPONSE', 'The assistant returned a response we could not read. Please try again.') }
    } catch (error) {
      if (error instanceof AppError) throw error
      console.error('Gemini request failed', { name: error?.name, status: error?.status, statusCode: error?.statusCode, code: error?.code })
      if (isQuotaError(error)) {
        markQuotaExhausted(provider)
        throw new AppError(429, 'AI_QUOTA_EXCEEDED', 'AI is temporarily unavailable because its daily request quota has been reached. Your work is saved. Choose Demo Mode or try Live AI again tomorrow.')
      }
      if (error?.status === 504 || error?.statusCode === 504 || ['TimeoutError', 'AbortError', 'RequestTimeoutError', 'APIConnectionTimeoutError', 'ContinuationInterruptedError'].includes(error?.name)) throw new AppError(504, 'AI_TIMEOUT', 'The assistant took too long to respond. Please try again.')
      if (error?.status === 503 || error?.statusCode === 503) throw new AppError(503, 'AI_TEMPORARILY_UNAVAILABLE', 'Gemini is temporarily unavailable. Please try again in a moment.')
      if (error?.status === 401 || error?.status === 403 || error?.statusCode === 401 || error?.statusCode === 403) throw new AppError(503, 'AI_KEY_REJECTED', 'The Gemini API key was rejected. Check the key configured on the backend.')
      if (error instanceof TypeError && /fetch failed/i.test(error.message)) throw new AppError(503, 'AI_NETWORK_UNAVAILABLE', 'The backend cannot reach Google AI Studio right now. Check its network connection and try again.')
      throw new AppError(502, 'AI_UNAVAILABLE', 'AI assistance is temporarily unavailable. Please try again shortly.')
    }
  }
}

export const generateStructured = createAIService()
export { DEFAULT_MODEL }
