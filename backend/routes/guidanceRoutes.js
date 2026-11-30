import { Router } from 'express'
import { validateAssistantRequest } from '../middleware/validation.js'
import { guidanceService } from '../services/guidanceService.js'

export function createGuidanceRouter(service = guidanceService) {
  const router = Router()
  router.post('/', async (req, res, next) => {
    try { res.json(await service({ ...validateAssistantRequest({ ...req.body, taskType: 'government_guidance' }), taskType: 'government_guidance' })) }
    catch (error) { next(error) }
  })
  return router
}
