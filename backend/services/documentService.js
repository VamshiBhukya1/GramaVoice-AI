import { AppError } from '../middleware/errors.js'
import { documentResponseSchema } from './schemas.js'
import { generateStructured } from './aiService.js'

const stringList = value => Array.isArray(value) && value.every(item => typeof item === 'string')

export function createDocumentService({ generate = generateStructured } = {}) {
  return async function explainDocument(request) {
    const prompt = JSON.stringify({ language: request.language, documentText: request.documentText,
      conversationHistory: request.conversationHistory, userQuestion: request.message,
      instructions: `Explain only the supplied document in simple ${request.language}. Do not add facts, requirements, interpretations, or deadlines that are not present in the text. DatesAndDeadlines must contain only date/deadline strings explicitly present in the document. ActionsRequired must reflect actions explicitly stated in it. Explain difficult terms in everyday language, not as legal advice. If the text is incomplete, ambiguous, or appears cut off, say what cannot be determined. State that this is an explanation, not a definitive legal interpretation. For a follow-up question, answer only using this same document and its conversation context; say when it does not contain the answer. Include short suggested questions the user could ask the relevant office.`,
    })
    const result = await generate({ systemInstruction: 'You are GramaVoice AI document explainer. Never fabricate content or give definitive legal interpretations. Return only the requested JSON.', prompt, schema: documentResponseSchema })
    const lists = ['importantInformation', 'difficultTerms', 'datesAndDeadlines', 'actionsRequired', 'questionsToAsk']
    const valid = result?.success === true && result.intent === 'document_explanation' && result.language === request.language
      && ['reply', 'summary', 'limitation'].every(key => typeof result[key] === 'string' && result[key].trim())
      && lists.every(key => Array.isArray(result[key]))
      && result.difficultTerms.every(item => typeof item?.term === 'string' && typeof item?.explanation === 'string')
      && ['importantInformation', 'datesAndDeadlines', 'actionsRequired', 'questionsToAsk'].every(key => stringList(result[key]))
      && typeof result.needsFollowUp === 'boolean' && typeof result.followUpQuestion === 'string'
      && (!result.needsFollowUp || result.followUpQuestion.trim())
    if (!valid) throw new AppError(502, 'AI_INVALID_RESPONSE', 'The document explanation was incomplete. Please try again.')
    const includes = value => request.documentText.toLocaleLowerCase().includes(value.toLocaleLowerCase())
    return { ...result,
      datesAndDeadlines: result.datesAndDeadlines.filter(includes),
      actionsRequired: result.actionsRequired.filter(includes),
      difficultTerms: result.difficultTerms.filter(item => includes(item.term)),
    }
  }
}

export const documentService = createDocumentService()
