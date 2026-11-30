import { AppError } from '../middleware/errors.js'
import { guidanceResponseSchema } from './schemas.js'
import { generateStructured } from './aiService.js'

function validResponse(value, language) {
  const strings = [value?.reply, value?.serviceTitle, value?.explanation, value?.verificationNotice]
  return value?.success === true && value.intent === 'government_guidance' && value.language === language
    && strings.every(item => typeof item === 'string' && item.trim())
    && ['steps', 'documents', 'notes'].every(key => Array.isArray(value[key]) && value[key].every(item => typeof item === 'string'))
    && typeof value.needsFollowUp === 'boolean' && typeof value.followUpQuestion === 'string'
    && (!value.needsFollowUp || value.followUpQuestion.trim())
}

export function createGuidanceService({ generate = generateStructured } = {}) {
  return async function getGuidance(request) {
    const prompt = JSON.stringify({ language: request.language, locationAndContext: request.conversationHistory, question: request.message,
      instructions: `Give simple, practical public-service guidance in ${request.language}. Identify the service. If state, district, or locality materially changes the process, ask one short follow-up before giving location-specific steps. Provide numbered steps and list documents only when reasonably confident, label such lists as commonly requested rather than official requirements. Never invent portal URLs, contacts, fees, deadlines, eligibility, or current policy. This system does not browse live government sources: explicitly say that procedures must be checked with the relevant official department or website, and never claim verification. Explain uncertainty and avoid legal conclusions.`,
    })
    const result = await generate({ systemInstruction: 'You are GramaVoice AI, a careful public-service guide. Never claim official authority or fabricate government requirements. Use short plain-language responses. Return only the requested JSON.', prompt, schema: guidanceResponseSchema })
    if (!validResponse(result, request.language)) throw new AppError(502, 'AI_INVALID_RESPONSE', 'The guidance response was incomplete. Please try again.')
    return result
  }
}

export const guidanceService = createGuidanceService()
