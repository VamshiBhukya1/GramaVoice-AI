import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from '../src/server.js'
import vercelApp from '../api/index.js'
import { createAIService, resetProviderQuotaBlock } from '../services/aiService.js'
import { createAssistantService } from '../services/assistantService.js'
import { createComplaintService } from '../services/complaintService.js'
import { AppError } from '../middleware/errors.js'
import { validateAssistantRequest } from '../middleware/validation.js'
import { validateDocumentAssistantRequest } from '../middleware/documentUploadValidation.js'
import { createFormService, createFormSchemaService } from '../services/formService.js'
import { createMultimodalDocumentService } from '../services/multimodalDocumentService.js'

const complaintDraft = (language = 'English', content = 'To the Concerned Municipal Authority\nSubject: Civic complaint\n\nPlease address the reported issue.') => ({
  success: true, documentType: 'complaint', intent: 'complaint', reply: 'I prepared a draft for you.',
  needsFollowUp: false, followUpQuestion: '', title: language === 'Telugu' ? 'ఫిర్యాదు' : 'Civic complaint',
  content, missingInformation: [], warnings: [], editable: true, language,
})
const followUp = (language = 'English') => ({
  success: true, documentType: 'complaint', intent: 'complaint', reply: 'I can help with that.',
  needsFollowUp: true, followUpQuestion: language === 'Telugu' ? 'మీ ప్రాంతం పేరు ఏమిటి?' : 'What is your village or locality?',
  title: language === 'Telugu' ? 'ఫిర్యాదు' : 'Civic complaint', content: '',
  missingInformation: ['location'], warnings: [], editable: true, language,
})
const assistantReply = (language = 'English') => ({
  success: true, intent: 'government_guidance', reply: language === 'Telugu' ? 'దయచేసి సంబంధిత కార్యాలయంలో ధృవీకరించండి.' : 'Please confirm the current details with the relevant office.',
  needsFollowUp: false, followUpQuestion: '', draft: null, language,
})

async function withServer(options, callback) {
  const server = createApp({ rateLimit: false, ...options }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}`
  try { await callback(base) } finally { server.close(); await once(server, 'close') }
}

async function post(base, path, payload) {
  const response = await fetch(`${base}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) })
  return { status: response.status, body: await response.json() }
}

test('Telugu water complaint asks for a location without inventing details', async () => {
  await withServer({ complaint: async request => { assert.equal(request.language, 'Telugu'); return followUp('Telugu') } }, async base => {
    const result = await post(base, '/api/complaint', { message: 'మా ఊరిలో నీళ్లు రావడం లేదు', language: 'Telugu' })
    assert.equal(result.status, 200); assert.equal(result.body.needsFollowUp, true); assert.equal(result.body.content, '')
  })
})

test('English garbage complaint returns a structured draft', async () => {
  await withServer({ complaint: async () => complaintDraft() }, async base => {
    const result = await post(base, '/api/complaint', { message: 'Garbage has not been collected on our street for a week.', language: 'English' })
    assert.equal(result.status, 200); assert.equal(result.body.documentType, 'complaint'); assert.equal(result.body.editable, true)
  })
})

test('complaint route asks a follow-up when location is missing', async () => {
  await withServer({ complaint: async () => followUp() }, async base => {
    const result = await post(base, '/api/complaint', { message: 'There is a broken streetlight.', language: 'English' })
    assert.equal(result.body.needsFollowUp, true); assert.match(result.body.followUpQuestion, /locality/)
  })
})

test('later message carries the prior complaint context and location', async () => {
  let captured
  await withServer({ complaint: async request => { captured = request; return complaintDraft() } }, async base => {
    await post(base, '/api/complaint', { message: 'Ramapuram', language: 'English', conversationHistory: [{ role: 'user', content: 'I want to complain about water supply.' }, { role: 'assistant', content: 'Which locality?' }] })
    assert.equal(captured.conversationHistory.length, 2); assert.match(captured.message, /Ramapuram/)
  })
})

test('complaint generation preserves Telugu output language', async () => {
  await withServer({ complaint: async () => complaintDraft('Telugu', 'కు: సంబంధిత మున్సిపల్ అధికారి\nవిషయం: నీటి సరఫరా') }, async base => {
    const result = await post(base, '/api/complaint', { message: 'నీటి సమస్య గురించి ఫిర్యాదు రాయండి. రామాపురం', language: 'te' })
    assert.equal(result.body.language, 'Telugu'); assert.match(result.body.content, /మున్సిపల్/)
  })
})

test('complaint generation preserves English output language', async () => {
  await withServer({ complaint: async () => complaintDraft('English') }, async base => {
    const result = await post(base, '/api/complaint', { message: 'Draft a road damage complaint for Ramapuram.', language: 'en' })
    assert.equal(result.body.language, 'English'); assert.match(result.body.content, /Concerned Municipal Authority/)
  })
})

test('complaint service normalizes model metadata but keeps the supplied draft text', async () => {
  const service = createComplaintService({ generate: async () => ({
    success: true, documentType: 'draft', intent: 'general_assistance', reply: '', needsFollowUp: false, followUpQuestion: '',
    title: '', content: 'To the local authority.\nPlease restore the water supply.', missingInformation: null, warnings: null, editable: false, language: 'English',
  }) })
  const result = await service({ message: 'Water has been unavailable in Ramapuram for three days.', language: 'English', conversationHistory: [] })
  assert.equal(result.intent, 'complaint'); assert.equal(result.documentType, 'complaint'); assert.equal(result.editable, true)
  assert.equal(result.title, 'Public service complaint'); assert.equal(result.content, 'To the local authority.\nPlease restore the water supply.')
})

test('complaint service asks one localized location follow-up and does not show a partial draft', async () => {
  const service = createComplaintService({ generate: async () => ({ success: true, needsFollowUp: true, followUpQuestion: '', content: 'An incomplete draft', language: 'Telugu' }) })
  const result = await service({ message: 'Water is not coming.', language: 'Telugu', conversationHistory: [] })
  assert.equal(result.needsFollowUp, true); assert.equal(result.content, ''); assert.match(result.followUpQuestion, /గ్రామం|ప్రాంతం/)
})

test('general public-service question uses the assistant route', async () => {
  await withServer({ assistant: async () => assistantReply() }, async base => {
    const result = await post(base, '/api/assistant', { message: 'How can I find the right local office?', language: 'English', taskType: 'government_guidance' })
    assert.equal(result.status, 200); assert.equal(result.body.intent, 'government_guidance')
  })
})

test('government guidance route preserves language and follow-up context', async () => {
  let captured
  const guidance = async request => {
    captured = request
    return { success: true, intent: 'government_guidance', language: 'Telugu', reply: 'ధృవీకరించండి.', serviceTitle: 'సేవ', explanation: 'వివరణ', steps: ['మొదటి దశ'], documents: [], notes: [], verificationNotice: 'అధికారిక కార్యాలయంలో ధృవీకరించండి.', needsFollowUp: false, followUpQuestion: '' }
  }
  await withServer({ guidance }, async base => {
    const result = await post(base, '/api/guidance', { message: 'జనన ధృవీకరణ పత్రం ఎలా పొందాలి?', language: 'Telugu', conversationHistory: [{ role: 'assistant', content: 'మీ రాష్ట్రం ఏది?' }] })
    assert.equal(result.status, 200); assert.equal(result.body.intent, 'government_guidance')
    assert.equal(captured.taskType, 'government_guidance'); assert.equal(captured.language, 'Telugu')
    assert.equal(captured.conversationHistory[0].content, 'మీ రాష్ట్రం ఏది?')
  })
})

test('form route validates and forwards editable values', async () => {
  let captured
  const form = async request => {
    captured = request
    return { success: true, intent: 'form_assistance', language: 'English', reply: 'I have noted the name.', needsFollowUp: true, followUpQuestion: 'Which village?', fieldUpdates: [] }
  }
  await withServer({ form }, async base => {
    const result = await post(base, '/api/form-assistance', { message: 'My name is Vamshi.', language: 'English', activeFieldId: 'applicantName', formValues: { applicantName: 'Vamshi' } })
    assert.equal(result.status, 200); assert.equal(result.body.needsFollowUp, true)
    assert.equal(captured.formValues.applicantName, 'Vamshi'); assert.equal(captured.activeFieldId, 'applicantName')
  })
})

test('document route forwards pasted text and selected language', async () => {
  let captured
  const document = async request => {
    captured = request
    return { success: true, intent: 'document_explanation', language: 'English', reply: 'This notice asks for a signed form.', summary: 'Submit a signed form.', importantInformation: [], difficultTerms: [], datesAndDeadlines: [], actionsRequired: [], questionsToAsk: [], limitation: 'Only supplied text is explained.', needsFollowUp: false, followUpQuestion: '' }
  }
  await withServer({ document }, async base => {
    const result = await post(base, '/api/document-explanation', { message: 'Explain this.', documentText: 'Please submit a signed form.', language: 'English' })
    assert.equal(result.status, 200); assert.equal(result.body.summary, 'Submit a signed form.')
    assert.equal(captured.documentText, 'Please submit a signed form.')
  })
})

test('empty document is rejected before invoking the AI service', async () => {
  let called = false
  await withServer({ document: async () => { called = true; return {} } }, async base => {
    const result = await post(base, '/api/document-explanation', { message: 'Explain this.', documentText: ' ', language: 'English' })
    assert.equal(result.status, 400); assert.equal(result.body.code, 'EMPTY_DOCUMENT'); assert.equal(called, false)
  })
})

test('empty request is rejected before invoking AI', async () => {
  let called = false
  await withServer({ assistant: async () => { called = true; return assistantReply() } }, async base => {
    const result = await post(base, '/api/assistant', { message: '   ', language: 'English' })
    assert.equal(result.status, 400); assert.equal(result.body.code, 'EMPTY_MESSAGE'); assert.equal(called, false)
  })
})

test('long message is rejected with a safe size error', async () => {
  await withServer({}, async base => {
    const result = await post(base, '/api/assistant', { message: 'x'.repeat(5001), language: 'English' })
    assert.equal(result.status, 413); assert.equal(result.body.code, 'MESSAGE_TOO_LONG')
  })
})

test('missing Gemini key returns an explicit configuration error', async () => {
  const generate = createAIService({ apiKey: '' })
  await assert.rejects(generate({ prompt: '{}', schema: {}, systemInstruction: '' }), error => error instanceof AppError && error.status === 503 && error.code === 'AI_NOT_CONFIGURED')
})

test('provider failure is sanitized for the caller', async () => {
  const generate = createAIService({ apiKey: 'test-key', clientFactory: () => ({ models: { generateContent: async () => { throw new Error('secret provider detail') } } }) })
  await assert.rejects(generate({ prompt: '{}', schema: {}, systemInstruction: '' }), error => error.status === 502 && error.code === 'AI_UNAVAILABLE' && !error.message.includes('secret'))
})

test('quota exhaustion is reported clearly without provider details', async () => {
  const generate = createAIService({ apiKey: 'test-key', clientFactory: () => ({ models: { generateContent: async () => { const error = new Error('private provider response'); error.status = 429; throw error } } }) })
  await assert.rejects(generate({ prompt: '{}', schema: {}, systemInstruction: '' }), error => error.status === 429 && error.code === 'AI_QUOTA_EXCEEDED' && error.message.includes('quota') && !error.message.includes('private'))
})

test('daily quota exhaustion blocks repeated provider requests until reset', async () => {
  resetProviderQuotaBlock()
  let calls = 0
  const generate = createAIService({ apiKey: 'test-key', clientFactory: () => ({ models: { generateContent: async () => {
    calls += 1
    const error = new Error('provider exhausted')
    error.cause = { code: 'RESOURCE_EXHAUSTED' }
    throw error
  } } }) })
  try {
    await assert.rejects(generate({ prompt: '{}', schema: {}, systemInstruction: '' }), error => error.code === 'AI_QUOTA_EXCEEDED')
    await assert.rejects(generate({ prompt: '{}', schema: {}, systemInstruction: '' }), error => error.code === 'AI_QUOTA_EXCEEDED')
    assert.equal(calls, 1)
  } finally { resetProviderQuotaBlock() }
})

test('provider deadline and network failures return actionable errors', async () => {
  const deadline = createAIService({ apiKey: 'test-key', clientFactory: () => ({ models: { generateContent: async () => { const error = new Error('provider detail'); error.status = 504; throw error } } }) })
  await assert.rejects(deadline({ prompt: '{}', schema: {}, systemInstruction: '' }), error => error.status === 504 && error.code === 'AI_TIMEOUT')
  const network = createAIService({ apiKey: 'test-key', clientFactory: () => ({ models: { generateContent: async () => { throw new TypeError('fetch failed') } } }) })
  await assert.rejects(network({ prompt: '{}', schema: {}, systemInstruction: '' }), error => error.status === 503 && error.code === 'AI_NETWORK_UNAVAILABLE' && !error.message.includes('fetch failed'))
})

test('unreadable provider JSON is rejected', async () => {
  const generate = createAIService({ apiKey: 'test-key', clientFactory: () => ({ models: { generateContent: async () => ({ text: 'not-json' }) } }) })
  await assert.rejects(generate({ prompt: '{}', schema: {}, systemInstruction: '' }), error => error.status === 502 && error.code === 'AI_INVALID_RESPONSE')
})

test('Gemini request uses structured JSON generation with the existing system rules', async () => {
  let request
  const generate = createAIService({ apiKey: 'test-key', model: 'gemini-3.6-flash', clientFactory: () => ({ models: { generateContent: async body => { request = body; return { text: '{"ready":true}' } } } }) })
  const result = await generate({ prompt: 'prompt', schema: { type: 'object' }, systemInstruction: 'rules' })
  assert.deepEqual(result, { ready: true })
  assert.equal(request.model, 'gemini-3.6-flash')
  assert.equal(request.config.systemInstruction, 'rules'); assert.equal(request.config.responseMimeType, 'application/json')
  assert.deepEqual(request.config.responseJsonSchema, { type: 'object' })
})

test('service rejects a structurally invalid model result', async () => {
  const assistant = createAssistantService({ generate: async () => ({ success: true, reply: 'missing required fields' }) })
  await withServer({ assistant }, async base => {
    const result = await post(base, '/api/assistant', { message: 'Help me.', language: 'English' })
    assert.equal(result.status, 502); assert.equal(result.body.code, 'AI_INVALID_RESPONSE'); assert.equal('stack' in result.body, false)
  })
})

test('conversation history is bounded to twelve recent messages', async () => {
  let captured
  await withServer({ assistant: async request => { captured = request; return assistantReply() } }, async base => {
    const conversationHistory = Array.from({ length: 20 }, (_, index) => ({ role: index % 2 ? 'assistant' : 'user', content: `message ${index}` }))
    await post(base, '/api/assistant', { message: 'Continue.', language: 'English', conversationHistory })
    assert.equal(captured.conversationHistory.length, 12); assert.equal(captured.conversationHistory[0].content, 'message 8')
  })
})

test('health reports unconfigured AI without exposing credentials', async () => {
  await withServer({}, async base => {
    const response = await fetch(`${base}/api/health`); const body = await response.json()
    assert.equal(response.status, 200); assert.equal(typeof body.aiConfigured, 'boolean'); assert.equal('apiKey' in body, false)
  })
})

test('Vercel entry exports the Express app and serves the health endpoint', async () => {
  const server = vercelApp.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}`
  try {
    const response = await fetch(`${base}/api/health`)
    assert.equal(response.status, 200)
    assert.equal((await response.json()).status, 'ok')
  } finally {
    server.close()
    await once(server, 'close')
  }
})

test('multimodal document route accepts a signature-checked PDF in memory', async () => {
  const pdf = Buffer.from('%PDF-1.4 demo').toString('base64')
  let captured
  await withServer({ aiDocument: async request => { captured = request; return { success: true, summary: 'Summary', reply: 'Read in English.' } } }, async base => {
    const result = await post(base, '/api/ai/document', { language: 'en-IN', action: 'explain', file: { name: 'notice.pdf', mimeType: 'application/pdf', dataBase64: pdf } })
    assert.equal(result.status, 200); assert.equal(captured.media.mimeType, 'application/pdf'); assert.equal(captured.fileName, 'notice.pdf')
  })
})

test('document upload limit is reduced on Vercel but remains larger for local Docker', () => {
  const bytes = Buffer.alloc(3 * 1024 * 1024 + 1)
  Buffer.from('%PDF-').copy(bytes)
  const request = { language: 'English', file: { mimeType: 'application/pdf', dataBase64: bytes.toString('base64') } }
  if (process.env.VERCEL === '1') {
    assert.throws(() => validateDocumentAssistantRequest(request), error => error.status === 413 && error.code === 'FILE_TOO_LARGE')
  } else {
    assert.doesNotThrow(() => validateDocumentAssistantRequest(request))
  }
})

test('multimodal document validation rejects a file with a mismatched signature', () => {
  assert.throws(() => validateDocumentAssistantRequest({ language: 'English', file: { mimeType: 'image/png', dataBase64: Buffer.from('not an image').toString('base64') } }), error => error.code === 'FILE_TYPE_MISMATCH')
})

test('form validation accepts a bounded dynamic schema and rejects unsafe field IDs', () => {
  const request = validateAssistantRequest({ message: 'My name is Asha', language: 'Tamil', taskType: 'form_assistance', formSchema: { formTitle: 'Application', fields: [{ id: 'applicantName', label: 'Name', type: 'text', required: true }] }, formValues: { applicantName: '' } })
  assert.equal(request.formSchema.fields[0].id, 'applicantName')
  assert.throws(() => validateAssistantRequest({ message: 'Hello', language: 'English', taskType: 'form_assistance', formSchema: { fields: [{ id: '__proto__', label: 'Unsafe', type: 'text', required: false }] } }), error => error.code === 'INVALID_FORM_SCHEMA')
})

test('form assistant constrains AI updates to the supplied dynamic schema', async () => {
  let generatedSchema
  const form = createFormService({ generate: async ({ schema }) => { generatedSchema = schema; return { success: true, intent: 'form_assistance', reply: 'I recorded the name.', needsFollowUp: true, followUpQuestion: 'What is your village?', fieldUpdates: [{ fieldId: 'fullName', value: 'Asha Rao', sourceQuote: 'My name is Asha Rao' }], language: 'English' } } })
  const request = validateAssistantRequest({ message: 'My name is Asha Rao', language: 'English', taskType: 'form_assistance', formSchema: { fields: [{ id: 'fullName', label: 'Full name', type: 'text', required: true }] }, formValues: {} })
  const result = await form(request)
  assert.deepEqual(generatedSchema.properties.fieldUpdates.items.properties.fieldId.enum, ['fullName'])
  assert.deepEqual(result.fieldUpdates, [{ fieldId: 'fullName', value: 'Asha Rao' }])
})

test('form schema generation builds safe task-specific fields in the selected language', async () => {
  let captured
  const service = createFormSchemaService({ generate: async request => {
    captured = request
    return { success: true, formTitle: 'Bank address request', fields: [
      { id: 'requestType', label: 'Request type', type: 'select', required: true, explanation: '', options: ['Address update', 'Passbook request'] },
      { id: 'newAddress', label: 'New address', type: 'textarea', required: true, explanation: 'Enter only the address you want on the letter.', options: [] },
      { id: 'accountNumber', label: 'Bank account number', type: 'text', required: true, explanation: '', options: [] },
    ] }
  } })
  const result = await service({ message: 'Help me write an address change request to my bank.', language: 'English', documentContext: '' })
  assert.match(captured.prompt, /address change request/)
  assert.equal(result.formTitle, 'Bank address request')
  assert.deepEqual(result.fields.map(field => field.id), ['requestType', 'newAddress'])
  assert.equal(result.fields[0].type, 'select')
  assert.equal(result.sensitiveFieldsOmitted, true)
  assert.equal(result.fields.some(field => field.id === 'accountNumber'), false)
})

test('form schema endpoint accepts a task and returns AI-generated fields', async () => {
  await withServer({ formSchema: async request => ({ success: true, formTitle: 'Pension application', language: request.language, fields: [{ id: 'applicantName', label: 'Name', type: 'text', required: true, explanation: '', options: [] }] }) }, async base => {
    const result = await post(base, '/api/form-assistance/schema', { message: 'Help me apply for a pension', language: 'English' })
    assert.equal(result.status, 200)
    assert.equal(result.body.formTitle, 'Pension application')
    assert.equal(result.body.fields[0].id, 'applicantName')
  })
})

test('document analyzer validates model-detected fields and sends media to the AI provider', async () => {
  let receivedMedia
  const analyzer = createMultimodalDocumentService({ generate: async request => {
    receivedMedia = request.media
    return { success: true, intent: 'document_explanation', language: 'English', reply: 'This is a form.', summary: 'A form.', extractedText: 'Name: ___', documentType: 'Application form', purpose: 'Apply for a public service.', documentClassification: 'application', requiredInformation: ['Name'], missingInformation: ['Name'], importantInformation: [], difficultTerms: [], datesAndDeadlines: [], actionsRequired: [], requiredDocuments: [], questionsToAsk: [], detectedFields: [{ id: 'name', label: 'Name', type: 'text', required: true, explanation: 'Your name', options: [] }, { id: 'accountNumber', label: 'Bank account number', type: 'text', required: true, explanation: '', options: [] }], limitation: '', needsFollowUp: false, followUpQuestion: '' }
  } })
  const request = validateDocumentAssistantRequest({ language: 'English', action: 'identify_fields', file: { mimeType: 'image/jpeg', dataBase64: Buffer.from([0xff,0xd8,0xff,0]).toString('base64') } })
  const result = await analyzer(request)
  assert.equal(receivedMedia.mimeType, 'image/jpeg'); assert.equal(result.detectedFields[0].id, 'name')
  assert.equal(result.documentClassification, 'application'); assert.deepEqual(result.requiredInformation, ['Name'])
  assert.equal(result.detectedFields.some(field => field.id === 'accountNumber'), false); assert.equal(result.sensitiveFieldsOmitted, true)
})
