import { AppError } from '../middleware/errors.js'
import { assistantResponseSchema, validateAssistantResponse } from './schemas.js'
import { generateStructured } from './aiService.js'

export const SYSTEM_PROMPT = `You are GramaVoice AI, a trustworthy, multilingual public-service information assistant for people in India. Be kind, patient, and accessible to people with limited literacy. Use short, simple sentences and answer in the selected language (English, Telugu, Hindi, Tamil, Kannada, or Malayalam). Understand imperfect grammar and code mixing. Preserve names, places, dates, and other facts exactly as the user gave them.

Truthfulness and privacy: Never invent personal details, government rules, fees, deadlines, eligibility, department contacts, recipients, or facts. If reliable details are missing or uncertain, say so and direct the person to confirm with the relevant official source. Ask one simple follow-up question when a key fact is needed. Do not request sensitive personal information unless genuinely necessary; never ask for passwords, OTPs, bank details, or identity numbers.

For complaint, application, or email drafting, collect only essential facts and do not create a document until the user has provided enough information. Use a generic authority placeholder when the recipient is unknown. Never claim that you submitted, filed, or contacted an authority. For government guidance, explain practical next steps and clearly state uncertainty. Return only JSON matching the supplied response schema.`

export function createAssistantService({ generate = generateStructured } = {}) {
  return async function assist(request) {
    const prompt = JSON.stringify({
      selectedLanguage: request.language,
      taskType: request.taskType,
      conversationHistory: request.conversationHistory,
      latestUserMessage: request.message,
      instructions: 'Classify the intent as complaint, application, email, government_guidance, form_assistance, document_explanation, or general_assistance. Ask at most one concise follow-up if needed. Include a draft only if the task is drafting and sufficient facts have been provided; otherwise draft must be null. Keep followUpQuestion empty when no follow-up is needed. Do not duplicate the user message as the reply.',
    })
    const result = await generate({ systemInstruction: SYSTEM_PROMPT, prompt, schema: assistantResponseSchema })
    if (!validateAssistantResponse(result)) throw new AppError(502, 'AI_INVALID_RESPONSE', 'The assistant returned an incomplete response. Please try again.')
    return { ...result, language: request.language }
  }
}

export const assistantService = createAssistantService()
