import { Router } from 'express'
import { assistantService } from '../services/assistantService.js'
import { validateAssistantRequest } from '../middleware/validation.js'

export function createAssistantRouter(service = assistantService) {
  const router = Router()
  router.post('/', async (req, res, next) => {
    try {
      const request = validateAssistantRequest(req.body)
      res.json(await service(request))
    } catch (error) { next(error) }
  })
  return router
}
