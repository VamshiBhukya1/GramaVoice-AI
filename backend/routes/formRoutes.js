import { Router } from 'express'
import { normalizeLanguage, validateAssistantRequest } from '../middleware/validation.js'
import { formSchemaService, formService } from '../services/formService.js'

export function createFormRouter(service = formService, schemaService = formSchemaService) {
  const router = Router()
  router.post('/schema', async (req, res, next) => {
    try {
      const message = typeof req.body?.message === 'string' ? req.body.message.trim() : ''
      const language = normalizeLanguage(req.body?.language)
      const documentContext = typeof req.body?.documentContext === 'string' ? req.body.documentContext.slice(0, 6000) : ''
      if (!message || message.length > 1000) return res.status(400).json({ success: false, code: 'INVALID_FORM_REQUEST', error: 'Describe the application in a short sentence.' })
      res.json(await schemaService({ message, language, documentContext }))
    } catch (error) { next(error) }
  })
  router.post('/', async (req, res, next) => {
    try { res.json(await service(validateAssistantRequest({ ...req.body, taskType: 'form_assistance' }))) }
    catch (error) { next(error) }
  })
  return router
}
