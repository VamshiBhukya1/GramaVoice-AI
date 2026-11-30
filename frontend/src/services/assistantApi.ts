import type { AssistantResult, ConversationTurn, LanguageName, TaskType } from '../types'

const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '')

export class AssistantApiError extends Error {
  constructor(message: string, public readonly status: number, public readonly code: string) { super(message); this.name = 'AssistantApiError' }
}

export async function generateFormSchema({ message, language, documentContext = '' }: { message: string; language: LanguageName; documentContext?: string }) {
  const response = await fetch(`${baseUrl}/api/form-assistance/schema`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, language, documentContext }),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new AssistantApiError(data?.error || 'The application form could not be prepared.', response.status, data?.code || 'FORM_SCHEMA_FAILED')
  if (!data?.success || !Array.isArray(data.fields) || !data.fields.length) throw new AssistantApiError('The application form could not be prepared. Please try again.', 502, 'INVALID_FORM_SCHEMA')
  return data as import('../types').FormSchema & { success: true }
}

function fileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('The selected file could not be read.'))
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : ''
      const comma = result.indexOf(',')
      if (comma < 0) reject(new Error('The selected file could not be read.'))
      else resolve(result.slice(comma + 1))
    }
    reader.readAsDataURL(file)
  })
}

export async function analyzeUploadedDocument({ file, language, action }: { file: File; language: LanguageName; action: 'explain' | 'extract' | 'summarize' | 'translate' | 'identify_fields' }) {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 60_000)
  try {
    const dataBase64 = await fileAsBase64(file)
    const response = await fetch(`${baseUrl}/api/ai/${file.type === 'application/pdf' ? 'document' : 'image'}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
      body: JSON.stringify({ language, action, file: { name: file.name, mimeType: file.type, dataBase64 } }),
    })
    const data = await response.json().catch(() => null)
    if (!response.ok) throw new AssistantApiError(data?.error || 'The document could not be processed.', response.status, data?.code || 'DOCUMENT_FAILED')
    if (!data?.success || typeof data.summary !== 'string') throw new AssistantApiError('The document analysis was incomplete. Please try again.', 502, 'INVALID_RESPONSE')
    return data as AssistantResult
  } catch (error) {
    if (error instanceof AssistantApiError) throw error
    if (error instanceof DOMException && error.name === 'AbortError') throw new AssistantApiError('Document analysis took too long. Try a smaller file or paste the text instead.', 504, 'REQUEST_TIMEOUT')
    throw new AssistantApiError(error instanceof Error ? error.message : 'Could not read the selected file.', 0, 'FILE_READ_FAILED')
  } finally { window.clearTimeout(timeout) }
}

export async function requestAssistant({ message, language, conversationHistory, taskType = 'general', complaint = false, documentText, formValues, activeFieldId, formSchema }: {
  message: string; language: LanguageName; conversationHistory: ConversationTurn[]; taskType?: TaskType; complaint?: boolean
  documentText?: string; formValues?: Record<string, string>; activeFieldId?: string; formSchema?: import('../types').FormSchema
}): Promise<AssistantResult> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 65_000)
  try {
    const route = complaint || taskType === 'complaint' ? 'complaint' : taskType === 'government_guidance' ? 'guidance' : taskType === 'form_assistance' ? 'form-assistance' : taskType === 'document_explanation' ? 'document-explanation' : 'assistant'
    const response = await fetch(`${baseUrl}/api/${route}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
      body: JSON.stringify({ message, language, conversationHistory, taskType, documentText, formValues, activeFieldId, formSchema }),
    })
    const data = await response.json().catch(() => null)
    if (!response.ok) throw new AssistantApiError(data?.error || 'The assistant could not complete that request.', response.status, data?.code || 'REQUEST_FAILED')
    if (!data || data.success !== true || typeof data.reply !== 'string' || !data.reply.trim()) throw new AssistantApiError('The assistant returned an incomplete response. Please try again.', 502, 'INVALID_RESPONSE')
    return data as AssistantResult
  } catch (error) {
    if (error instanceof AssistantApiError) throw error
    if (error instanceof DOMException && error.name === 'AbortError') throw new AssistantApiError('The assistant took too long to respond. Please try again.', 504, 'REQUEST_TIMEOUT')
    throw new AssistantApiError('Could not connect to GramaVoice AI. Check that the backend is running, then try again.', 0, 'API_UNAVAILABLE')
  } finally { window.clearTimeout(timeout) }
}
