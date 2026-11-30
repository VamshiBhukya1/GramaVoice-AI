import { AppError } from '../middleware/errors.js'
import { complaintResponseSchema, validateComplaintResponse } from './schemas.js'
import { SYSTEM_PROMPT } from './assistantService.js'
import { generateStructured } from './aiService.js'

export function createComplaintService({ generate = generateStructured } = {}) {
  return async function generateComplaint(request) {
    const prompt = JSON.stringify({
      selectedLanguage: request.language,
      conversationHistory: request.conversationHistory,
      latestUserMessage: request.message,
      instructions: `Draft a civic complaint in ${request.language}. Use only the specific issue and facts stated in the user's messages. Do not introduce a different issue or combine unrelated issues. Treat a supplied village, town, district, locality, or street as a sufficient location; do not demand a ward or street when the user has already provided a usable locality. After the user answers a location question, use that answer and proceed to a draft unless a genuinely essential fact is still missing. Do not request duration, applicant name, contact details, ward number, or other optional details unless the user volunteers them or the complaint cannot be understood without them. Ask at most one short follow-up in ${request.language}. If a genuinely necessary fact is missing, set needsFollowUp=true, provide the question, leave content empty, and list only the missing fact. Otherwise draft a respectful, editable complaint with a recipient placeholder if the authority is unknown, a subject based only on the stated issue, greeting, the known facts, a reasonable request for action, closing, and optional signature. Never invent recipient names, dates, duration, departments, or personal details. Never say the complaint was officially submitted. Keep title, reply, follow-up, and complaint content in ${request.language}. Set documentType to complaint and editable to true.`,
    })
    const generated = await generate({ systemInstruction: SYSTEM_PROMPT, prompt, schema: complaintResponseSchema })
    const result = normalizeComplaintResponse(generated, request.language)
    if (!validateComplaintResponse(result)) throw new AppError(502, 'AI_INVALID_RESPONSE', 'The complaint draft was incomplete. Please try again.')
    return { ...result, language: request.language }
  }
}

function normalizeComplaintResponse(value, language) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value
  const telugu = language === 'Telugu'
  const result = {
    ...value,
    documentType: 'complaint',
    intent: 'complaint',
    language: value.language,
    editable: true,
    title: typeof value.title === 'string' && value.title.trim() ? value.title.trim() : (telugu ? 'ప్రజా సమస్యపై ఫిర్యాదు' : 'Public service complaint'),
    reply: typeof value.reply === 'string' && value.reply.trim() ? value.reply.trim() : (telugu ? 'దయచేసి ఈ ముసాయిదాను పరిశీలించండి.' : 'Please review this complaint draft.'),
    missingInformation: Array.isArray(value.missingInformation) ? value.missingInformation.filter(item => typeof item === 'string') : [],
    warnings: Array.isArray(value.warnings) ? value.warnings.filter(item => typeof item === 'string') : [],
    followUpQuestion: typeof value.followUpQuestion === 'string' ? value.followUpQuestion.trim() : '',
  }
  if (result.needsFollowUp === true) {
    result.content = ''
    if (!result.followUpQuestion) result.followUpQuestion = telugu ? 'ఈ సమస్య ఏ గ్రామం లేదా ప్రాంతంలో ఉంది?' : 'Which village or locality should this complaint mention?'
  } else if (typeof result.content !== 'string' || !result.content.trim()) {
    if (result.followUpQuestion) {
      result.needsFollowUp = true
      result.content = ''
    }
  } else {
    result.content = result.content.trim()
  }
  return result
}

export const complaintService = createComplaintService()
