import { AppError } from './errors.js'

const TASK_TYPES = new Set(['general', 'complaint', 'application', 'email', 'government_guidance', 'form_assistance', 'document_explanation'])
export const LANGUAGES = { en: 'English', 'en-in': 'English', english: 'English', te: 'Telugu', 'te-in': 'Telugu', telugu: 'Telugu', hi: 'Hindi', 'hi-in': 'Hindi', hindi: 'Hindi', ta: 'Tamil', 'ta-in': 'Tamil', tamil: 'Tamil', kn: 'Kannada', 'kn-in': 'Kannada', kannada: 'Kannada', ml: 'Malayalam', 'ml-in': 'Malayalam', malayalam: 'Malayalam' }
export const FORM_FIELDS = ['applicantName', 'locality', 'address', 'contact', 'reason', 'applicationDate']
const FORM_FIELD_TYPES = new Set(['text', 'number', 'date', 'tel', 'textarea', 'select', 'radio', 'checkbox', 'address', 'attachment', 'signature', 'manual'])

function validateFormSchema(value, language) {
  if (value === undefined) return { formTitle: 'Public-service request', language, fields: [
    { id: 'applicantName', label: 'Applicant full name', type: 'text', required: true },
    { id: 'locality', label: 'Village or locality', type: 'text', required: true },
    { id: 'address', label: 'Address', type: 'textarea', required: false },
    { id: 'contact', label: 'Contact', type: 'tel', required: false },
    { id: 'reason', label: 'Request details', type: 'textarea', required: true },
    { id: 'applicationDate', label: 'Date', type: 'date', required: false },
  ] }
  if (!value || typeof value !== 'object' || !Array.isArray(value.fields) || !value.fields.length || value.fields.length > 30)
    throw new AppError(400, 'INVALID_FORM_SCHEMA', 'The form schema is invalid.')
  const seen = new Set()
  const fields = value.fields.map(field => {
    if (!field || typeof field.id !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(field.id) || seen.has(field.id) || typeof field.label !== 'string' || !field.label.trim() || field.label.length > 100 || !FORM_FIELD_TYPES.has(field.type) || typeof field.required !== 'boolean')
      throw new AppError(400, 'INVALID_FORM_SCHEMA', 'A form field is invalid.')
    seen.add(field.id)
    const options = Array.isArray(field.options) ? field.options : []
    if (options.length > 20 || options.some(option => typeof option !== 'string' || !option.trim() || option.length > 100) || ['select', 'radio'].includes(field.type) && !options.length)
      throw new AppError(400, 'INVALID_FORM_SCHEMA', 'A form field has invalid choices.')
    const location = field.location && ['x', 'y', 'width', 'height'].every(key => Number.isFinite(field.location[key]))
      ? Object.fromEntries(['x', 'y', 'width', 'height'].map(key => [key, Math.max(0, Math.min(1, field.location[key]))]))
      : undefined
    return { id: field.id, label: field.label.trim(), type: field.type, required: field.type === 'manual' ? false : field.required, explanation: typeof field.explanation === 'string' ? field.explanation.slice(0, 300) : '', section: typeof field.section === 'string' ? field.section.slice(0, 100) : '', writingLanguage: typeof field.writingLanguage === 'string' ? field.writingLanguage.slice(0, 40) : '', location, options }
  })
  return { formTitle: typeof value.formTitle === 'string' ? value.formTitle.trim().slice(0, 120) : 'Application form', language, fields }
}

export function normalizeLanguage(value) {
  const key = typeof value === 'string' ? value.toLowerCase() : ''
  const normalized = Object.hasOwn(LANGUAGES, key) ? LANGUAGES[key] : undefined
  if (normalized) return normalized
  throw new AppError(400, 'INVALID_LANGUAGE', 'Choose English, Telugu, Hindi, Tamil, Kannada, or Malayalam.')
}

export function validateAssistantRequest(body, { complaint = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new AppError(400, 'INVALID_REQUEST', 'Send a message and choose a language.')
  const message = typeof body.message === 'string' ? body.message.trim() : ''
  if (!message) throw new AppError(400, 'EMPTY_MESSAGE', 'Please enter or speak a message first.')
  if (message.length > 5000) throw new AppError(413, 'MESSAGE_TOO_LONG', 'Please keep each message under 5,000 characters.')
  const language = normalizeLanguage(body.language ?? 'English')
  const taskType = complaint ? 'complaint' : (body.taskType ?? 'general')
  if (!TASK_TYPES.has(taskType)) throw new AppError(400, 'INVALID_TASK_TYPE', 'That request type is not supported.')

  const rawHistory = body.conversationHistory ?? []
  if (!Array.isArray(rawHistory)) throw new AppError(400, 'INVALID_HISTORY', 'Conversation history must be a list of messages.')
  const conversationHistory = rawHistory.slice(-12).map(item => {
    if (!item || !['user', 'assistant'].includes(item.role) || typeof item.content !== 'string') {
      throw new AppError(400, 'INVALID_HISTORY', 'Conversation history contains an invalid message.')
    }
    const content = item.content.trim()
    if (!content || content.length > 2000) throw new AppError(400, 'INVALID_HISTORY', 'Each earlier message must be between 1 and 2,000 characters.')
    return { role: item.role, content }
  })
  const historySize = conversationHistory.reduce((total, item) => total + item.content.length, 0)
  if (historySize > 10000) throw new AppError(413, 'HISTORY_TOO_LARGE', 'This conversation is too long to send. Start a new conversation and try again.')
  const request = { message, language, taskType, conversationHistory }
  if (taskType === 'form_assistance') {
    const formSchema = validateFormSchema(body.formSchema, language)
    const allowedFields = new Set(formSchema.fields.map(field => field.id))
    const values = body.formValues ?? {}
    if (!values || typeof values !== 'object' || Array.isArray(values)) throw new AppError(400, 'INVALID_FORM_VALUES', 'Form answers must be provided as a set of named fields.')
    const formValues = {}
    for (const [field, value] of Object.entries(values)) {
      if (!allowedFields.has(field) || typeof value !== 'string') throw new AppError(400, 'INVALID_FORM_VALUES', 'A form answer was invalid.')
      const max = formSchema.fields.find(item => item.id === field)?.type === 'textarea' ? 1200 : 400
      if (value.length > max) throw new AppError(400, 'INVALID_FORM_VALUES', 'A form answer is too long.')
      formValues[field] = value.trim()
    }
    const activeFieldId = body.activeFieldId ?? ''
    if (activeFieldId && !allowedFields.has(activeFieldId)) throw new AppError(400, 'INVALID_FORM_FIELD', 'That form field is not supported.')
    request.formValues = formValues
    request.activeFieldId = activeFieldId
    request.formSchema = formSchema
  }
  return request
}

export function validateDocumentRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new AppError(400, 'INVALID_REQUEST', 'Provide the document text and choose a language.')
  const documentText = typeof body.documentText === 'string' ? body.documentText.trim() : ''
  if (!documentText) throw new AppError(400, 'EMPTY_DOCUMENT', 'Paste the text you want explained first.')
  if (documentText.length > 8000) throw new AppError(413, 'DOCUMENT_TOO_LONG', 'Please keep document text under 8,000 characters.')
  const request = validateAssistantRequest({
    ...body, message: typeof body.message === 'string' && body.message.trim() ? body.message : 'Please explain this document.', taskType: 'document_explanation',
  })
  if (request.message.length > 1000) throw new AppError(400, 'QUESTION_TOO_LONG', 'Please keep your document question under 1,000 characters.')
  return { ...request, documentText }
}
