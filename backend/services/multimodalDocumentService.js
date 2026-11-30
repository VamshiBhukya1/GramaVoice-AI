import { AppError } from '../middleware/errors.js'
import { multimodalDocumentResponseSchema } from './schemas.js'
import { generateStructured } from './aiService.js'

const FIELD_TYPES = new Set(['text', 'number', 'date', 'tel', 'textarea', 'select', 'radio', 'checkbox', 'address', 'attachment', 'signature'])
const SENSITIVE_FIELD = /\b(password|passcode|pin|otp|one[- ]time code|cvv|cvc|security code|bank login|internet banking|online banking|account number|account no\.?|card number|aadhaar|aadhar|pan number|passport number|identity number)\b/i
const strings = value => Array.isArray(value) && value.every(item => typeof item === 'string')
const MAX_OUTPUT_TOKENS = { explain: 2500, summarize: 1600, translate: 5000, identify_fields: 3000, extract: 8192, question: 1800 }

function cleanDetectedFields(value) {
  if (!Array.isArray(value)) return []
  const seen = new Set()
  return value.slice(0, 30).flatMap(field => {
    if (!field || typeof field !== 'object' || typeof field.id !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(field.id)) return []
    if (seen.has(field.id) || typeof field.label !== 'string' || !field.label.trim() || field.label.length > 100 || !FIELD_TYPES.has(field.type) || typeof field.required !== 'boolean') return []
    const sensitiveText = `${field.id} ${field.label} ${field.explanation || ''}`
    if (SENSITIVE_FIELD.test(sensitiveText)) return []
    seen.add(field.id)
    const options = strings(field.options) ? field.options.filter(option => option.trim() && option.length <= 100).slice(0, 20) : []
    const type = ['select', 'radio'].includes(field.type) && !options.length ? 'text' : field.type
    const location = field.location && ['x', 'y', 'width', 'height'].every(key => Number.isFinite(field.location[key]))
      ? { x: Math.max(0, Math.min(1, field.location.x)), y: Math.max(0, Math.min(1, field.location.y)), width: Math.max(0, Math.min(1, field.location.width)), height: Math.max(0, Math.min(1, field.location.height)) }
      : undefined
    return [{ id: field.id, label: field.label.trim(), type, required: field.required, explanation: typeof field.explanation === 'string' ? field.explanation.slice(0, 300) : '', section: typeof field.section === 'string' ? field.section.slice(0, 100) : '', writingLanguage: typeof field.writingLanguage === 'string' ? field.writingLanguage.slice(0, 40) : '', location, options }]
  })
}

export function createMultimodalDocumentService({ generate = generateStructured } = {}) {
  return async function analyzeDocument(request) {
    const instructionByAction = {
      explain: 'Explain the document in plain language.',
      extract: 'Transcribe all clearly legible text faithfully. Mark unclear portions as unreadable; do not guess.',
      summarize: 'Give a short, plain-language summary.',
      translate: `Translate the legible content into ${request.language}. Keep names, numbers, and dates faithful to the source.`,
      identify_fields: 'Identify visible form fields and their labels, sections, field kinds (including checkboxes and signature areas), and approximate normalized page locations. A field location uses x, y, width, and height from 0 to 1 relative to the full page. Do not fill personal information or infer answers.',
      question: 'Answer the user question only using the supplied document. Say when the document does not contain the answer.',
    }
    const prompt = JSON.stringify({
      selectedLanguage: request.language,
      requestedAction: instructionByAction[request.action],
      fieldInstructionRule: request.action === 'identify_fields'
        ? `Explain each visible field as a direct instruction in ${request.language}, not a definition. Detect writing language when clear; preserve names. For signatures say sign, for checkboxes say mark the applicable box, and give short examples for dates/addresses. Include section and normalized location only when clear; never ask for credentials, account numbers, or identity numbers in chat.`
        : undefined,
      userQuestion: request.question,
      priorExtractedDocumentContext: request.documentContext || undefined,
      instructions: `Use only visible information from the supplied document. Mark unreadable text instead of guessing. Do not invent names, dates, amounts, requirements, eligibility, or legal conclusions. List requested or missing details, dates, and actions only when stated or visibly blank. Classify the document as an application, notice, correspondence, identity document, other, or unclear. Respond in ${request.language}; nothing is being submitted.`,
    })
    const result = await generate({
      systemInstruction: 'You are GramaVoice AI document reader. Read the user-supplied image or PDF carefully, protect privacy, never fabricate source text, and distinguish transcription from explanation. Return only the supplied JSON schema.',
      prompt,
      schema: multimodalDocumentResponseSchema,
      media: request.media || undefined,
      maxOutputTokens: MAX_OUTPUT_TOKENS[request.action],
    })
    const valid = result?.success === true && result.intent === 'document_explanation' && result.language === request.language
      && ['reply', 'summary', 'extractedText', 'documentType', 'purpose', 'limitation'].every(key => typeof result[key] === 'string')
      && ['application', 'informational', 'correspondence', 'identity_document', 'other', 'unclear'].includes(result.documentClassification)
      && ['requiredInformation', 'missingInformation', 'importantInformation', 'datesAndDeadlines', 'actionsRequired', 'requiredDocuments', 'questionsToAsk', 'detectedFields'].every(key => Array.isArray(result[key]))
      && Array.isArray(result.difficultTerms) && result.difficultTerms.every(item => typeof item?.term === 'string' && typeof item?.explanation === 'string')
      && typeof result.needsFollowUp === 'boolean' && typeof result.followUpQuestion === 'string'
    if (!valid) throw new AppError(502, 'AI_INVALID_RESPONSE', 'The document analysis was incomplete. Please try again or use pasted text.')
    const documentContext = (result.extractedText.trim() || [result.summary, ...result.importantInformation, ...result.datesAndDeadlines, ...result.actionsRequired].join('\n')).slice(0, 12_000)
    const detectedFields = cleanDetectedFields(result.detectedFields)
    const omittedSensitiveFields = result.detectedFields.filter(field => field && SENSITIVE_FIELD.test(`${field.id || ''} ${field.label || ''} ${field.explanation || ''}`)).map(field => typeof field.label === 'string' ? field.label.slice(0, 100) : 'Sensitive field').slice(0, 12)
    const sensitiveFieldsOmitted = omittedSensitiveFields.length > 0
    return { ...result, detectedFields, sensitiveFieldsOmitted, omittedSensitiveFields, safetyNotice: sensitiveFieldsOmitted ? 'For your safety, this assistant does not collect passwords, PINs, OTPs, card security codes, account numbers, or identity numbers. Complete those fields directly on the paper with the official institution.' : '', documentContext, sourceType: request.media?.mimeType === 'application/pdf' ? 'pdf' : request.media ? 'image' : 'text' }
  }
}

export const multimodalDocumentService = createMultimodalDocumentService()
