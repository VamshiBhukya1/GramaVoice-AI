import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { createAssistantRouter } from '../routes/assistantRoutes.js'
import { createComplaintRouter } from '../routes/complaintRoutes.js'
import { createGuidanceRouter } from '../routes/guidanceRoutes.js'
import { createFormRouter } from '../routes/formRoutes.js'
import { createDocumentRouter } from '../routes/documentRoutes.js'
import { createAiDocumentRouter } from '../routes/aiDocumentRoutes.js'
import { createRateLimiter } from '../middleware/rateLimit.js'
import { errorHandler } from '../middleware/errors.js'
import { DEFAULT_MODEL } from '../services/aiService.js'

export function createApp({ assistant, complaint, guidance, form, formSchema, document, aiDocument, rateLimit = true } = {}) {
  const app = express()
  const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',').map(origin => origin.trim()).filter(Boolean)
  app.disable('x-powered-by')
  app.use(cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
      return callback(null, false)
    },
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type'],
  }))
  app.use(express.json({ limit: '16mb', strict: true }))
  if (rateLimit) app.use('/api', createRateLimiter())
  app.get('/api/health', (_req, res) => res.json({
    status: 'ok', service: 'GramaVoice AI API', aiConfigured: Boolean(process.env.GEMINI_API_KEY), model: process.env.AI_MODEL || DEFAULT_MODEL,
  }))
  app.use('/api/assistant', createAssistantRouter(assistant))
  app.use('/api/complaint', createComplaintRouter(complaint))
  app.use('/api/guidance', createGuidanceRouter(guidance))
  app.use('/api/form-assistance', createFormRouter(form, formSchema))
  app.use('/api/document-explanation', createDocumentRouter(document))
  app.use('/api/ai', createAiDocumentRouter(aiDocument))
  app.use((_req, res) => res.status(404).json({ success: false, code: 'NOT_FOUND', error: 'That API endpoint was not found.' }))
  app.use(errorHandler)
  return app
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])
if (isMain) {
  const port = Number(process.env.PORT) || 5000
  createApp().listen(port, () => console.log(`GramaVoice API listening on port ${port}`))
}
