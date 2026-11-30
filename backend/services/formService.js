import { AppError } from '../middleware/errors.js'
import { formResponseSchema, formSchemaResponseSchema } from './schemas.js'
import { generateStructured } from './aiService.js'

const SENSITIVE_FORM_FIELD = /\b(password|passcode|pin|otp|one[- ]time code|cvv|cvc|security code|bank login|internet banking|online banking|account number|account no\.?|card number|aadhaar|aadhar|pan number|passport number|identity number)\b/i

export function createFormService({ generate = generateStructured } = {}) {
  return async function assistWithForm(request) {
    const prompt = JSON.stringify({ language: request.language, conversationHistory: request.conversationHistory,
      latestAnswerOrQuestion: request.message, activeFieldId: request.activeFieldId,
      alreadyEnteredValues: request.formValues,
      formSchema: request.formSchema,
      instructions: `Help complete this form conversationally in ${request.language}. Only suggest field values explicitly supplied by the user in this conversation; preserve spelling, names, dates, and place names. Never fill unknowns or infer personal information. Return fieldUpdates only for values the user clearly stated, use exact field IDs from formSchema, and include sourceQuote copied exactly from a user message for every update. Do not re-suggest values merely because they appear in alreadyEnteredValues. Ask one simple question at a time, prefer activeFieldId if supplied, and do not ask for optional or manual fields. For manual fields, tell the user to write directly on their paper and never ask them to speak/type the value. Never request passwords, OTPs, banking credentials, or ID numbers. Clarify that this is a draft and is not sent anywhere.`,
    })
    const schema = structuredClone(formResponseSchema)
    schema.properties.fieldUpdates.items.properties.fieldId.enum = request.formSchema.fields.map(field => field.id)
    const result = await generate({ systemInstruction: 'You are GramaVoice AI form helper. Respect privacy, do not invent field values, and keep each question simple. Return only the requested JSON.', prompt, schema })
    const updates = result?.fieldUpdates
    const allowedFields = new Set(request.formSchema.fields.map(field => field.id))
    const valid = result?.success === true && result.intent === 'form_assistance' && result.language === request.language
      && typeof result.reply === 'string' && result.reply.trim() && typeof result.needsFollowUp === 'boolean'
      && typeof result.followUpQuestion === 'string' && (!result.needsFollowUp || result.followUpQuestion.trim())
      && Array.isArray(updates) && updates.every(item => allowedFields.has(item?.fieldId) && typeof item.value === 'string' && item.value.length <= 1200 && typeof item.sourceQuote === 'string')
    if (!valid) throw new AppError(502, 'AI_INVALID_RESPONSE', 'The form assistance response was incomplete. Please try again.')
    const userText = [...request.conversationHistory.filter(turn => turn.role === 'user').map(turn => turn.content), request.message].join('\n').toLocaleLowerCase()
    const seen = new Set()
    const fieldUpdates = updates.filter(item => {
      if (seen.has(item.fieldId) || !item.value.trim() || !item.sourceQuote.trim() || !userText.includes(item.sourceQuote.trim().toLocaleLowerCase())) return false
      seen.add(item.fieldId); return true
    }).filter(item => request.formSchema.fields.find(field => field.id === item.fieldId)?.type !== 'manual').map(({ fieldId, value }) => ({ fieldId, value }))
    return { ...result, fieldUpdates }
  }
}

export const formService = createFormService()

export function createFormSchemaService({ generate = generateStructured } = {}) {
  return async function createFormSchema({ message, language, documentContext = '' }) {
    const result = await generate({
      systemInstruction: 'You design short, accessible application forms. Never request bank passwords, PINs, OTPs, CVV, online banking credentials, or government identity numbers. Do not invent official requirements. Ask only for ordinary details needed to prepare an editable draft. Return JSON only.',
      prompt: JSON.stringify({
        task: message,
        documentContext: documentContext.slice(0, 6000) || undefined,
        language,
        fieldInstructionRule: `Write each field explanation as a direct instruction in ${language}, for example: Write your full name here exactly as it appears on your official document.`,
        instructions: `Create a relevant dynamic form schema for this task in ${language}. Include 3 to 12 useful fields, ask for one answer at a time, mark only clearly necessary fields required, keep optional fields optional, and use concise labels with simple explanations. For bank requests only collect safe correspondence/application details; never collect account numbers, card numbers, government ID numbers, or credentials. Use stable English camelCase field IDs.`,
      }),
      schema: formSchemaResponseSchema,
      maxOutputTokens: 1800,
    })
    const allowedTypes = new Set(['text', 'number', 'date', 'tel', 'textarea', 'select', 'radio', 'checkbox', 'address', 'signature', 'manual'])
    if (result?.success !== true || typeof result.formTitle !== 'string' || !result.formTitle.trim()
      || !Array.isArray(result.fields) || result.fields.length < 1 || result.fields.length > 12) {
      throw new AppError(502, 'AI_INVALID_FORM_SCHEMA', 'The assistant could not prepare this form. Please describe the application another way.')
    }
    const safeFields = result.fields.filter(field => !SENSITIVE_FORM_FIELD.test(`${field?.id || ''} ${field?.label || ''} ${field?.explanation || ''}`))
    const omittedSensitiveFields = result.fields.filter(field => SENSITIVE_FORM_FIELD.test(`${field?.id || ''} ${field?.label || ''} ${field?.explanation || ''}`)).map(field => typeof field?.label === 'string' ? field.label.slice(0, 100) : 'Sensitive field').slice(0, 12)
    if (!safeFields.length) throw new AppError(422, 'SENSITIVE_FIELDS_OMITTED', 'This form asks for sensitive banking or identity details that GramaVoice cannot collect. Complete those fields directly with the official institution.')
    const seen = new Set()
    const fields = safeFields.map(field => {
      if (!field || typeof field.id !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(field.id) || seen.has(field.id)
        || typeof field.label !== 'string' || !field.label.trim() || field.label.length > 100
        || !allowedTypes.has(field.type) || typeof field.required !== 'boolean') {
        throw new AppError(502, 'AI_INVALID_FORM_SCHEMA', 'The assistant returned an invalid form. Please try again.')
      }
      seen.add(field.id)
      const options = Array.isArray(field.options) ? field.options.filter(item => typeof item === 'string' && item.trim() && item.length <= 100).slice(0, 20) : []
      const type = ['select', 'radio'].includes(field.type) && options.length === 0 ? 'text' : field.type
      const location = field.location && ['x', 'y', 'width', 'height'].every(key => Number.isFinite(field.location[key]))
        ? Object.fromEntries(['x', 'y', 'width', 'height'].map(key => [key, Math.max(0, Math.min(1, field.location[key]))]))
        : undefined
      return { id: field.id, label: field.label.trim(), type, required: field.type === 'manual' ? false : field.required, explanation: typeof field.explanation === 'string' ? field.explanation.slice(0, 300) : '', section: typeof field.section === 'string' ? field.section.slice(0, 100) : '', writingLanguage: typeof field.writingLanguage === 'string' ? field.writingLanguage.slice(0, 40) : '', location, options }
    })
    return { success: true, formTitle: result.formTitle.trim().slice(0, 120), language, fields, sensitiveFieldsOmitted: omittedSensitiveFields.length > 0, omittedSensitiveFields }
  }
}

export const formSchemaService = createFormSchemaService()
