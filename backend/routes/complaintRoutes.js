import { Router } from 'express'
import { complaintService } from '../services/complaintService.js'
import { validateAssistantRequest } from '../middleware/validation.js'

export function createComplaintRouter(service = complaintService) {
  const router = Router()
  router.post('/', async (req, res, next) => {
    try {
      const request = validateAssistantRequest(req.body, { complaint: true })
      res.json(await service(request))
    } catch (error) { next(error) }
  })
  return router
}
