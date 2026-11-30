import { Router } from 'express'
import { validateDocumentRequest } from '../middleware/validation.js'
import { documentService } from '../services/documentService.js'

export function createDocumentRouter(service = documentService) {
  const router = Router()
  router.post('/', async (req, res, next) => {
    try { res.json(await service(validateDocumentRequest(req.body))) }
    catch (error) { next(error) }
  })
  return router
}
