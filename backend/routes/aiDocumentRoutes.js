import { Router } from 'express'
import { validateDocumentAssistantRequest } from '../middleware/documentUploadValidation.js'
import { multimodalDocumentService } from '../services/multimodalDocumentService.js'

export function createAiDocumentRouter(service = multimodalDocumentService) {
  const router = Router()
  const handler = async (req, res, next) => {
    try { res.json(await service(validateDocumentAssistantRequest(req.body))) }
    catch (error) { next(error) }
  }
  router.post('/document', handler)
  router.post('/image', handler)
  return router
}
