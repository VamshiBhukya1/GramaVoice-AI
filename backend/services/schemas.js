const languages = ['English', 'Telugu', 'Hindi', 'Tamil', 'Kannada', 'Malayalam']
const intents = ['complaint', 'application', 'email', 'government_guidance', 'form_assistance', 'document_explanation', 'general_assistance']

export const assistantResponseSchema = {
  type: 'object',
  properties: {
    success: { type: 'boolean' },
    intent: { type: 'string', enum: intents },
    reply: { type: 'string' },
    needsFollowUp: { type: 'boolean' },
    followUpQuestion: { type: 'string' },
    draft: { type: ['object', 'null'], properties: {
      title: { type: 'string' }, content: { type: 'string' },
      missingInformation: { type: 'array', items: { type: 'string' } },
      warnings: { type: 'array', items: { type: 'string' } }, editable: { type: 'boolean' },
    }, required: ['title', 'content', 'missingInformation', 'warnings', 'editable'] },
    language: { type: 'string', enum: languages },
  },
  required: ['success', 'intent', 'reply', 'needsFollowUp', 'followUpQuestion', 'draft', 'language'],
}

export const complaintResponseSchema = {
  type: 'object',
  properties: {
    success: { type: 'boolean' }, documentType: { type: 'string', enum: ['complaint'] },
    intent: { type: 'string', enum: intents }, reply: { type: 'string' },
    needsFollowUp: { type: 'boolean' }, followUpQuestion: { type: 'string' },
    title: { type: 'string' }, content: { type: 'string' },
    missingInformation: { type: 'array', items: { type: 'string' } },
    warnings: { type: 'array', items: { type: 'string' } }, editable: { type: 'boolean' },
    language: { type: 'string', enum: languages },
  },
  required: ['success', 'documentType', 'intent', 'reply', 'needsFollowUp', 'followUpQuestion', 'title', 'content', 'missingInformation', 'warnings', 'editable', 'language'],
}

export const guidanceResponseSchema = {
  type: 'object',
  properties: {
    success: { type: 'boolean' }, intent: { type: 'string', enum: ['government_guidance'] },
    reply: { type: 'string' }, serviceTitle: { type: 'string' }, explanation: { type: 'string' },
    steps: { type: 'array', items: { type: 'string' } }, documents: { type: 'array', items: { type: 'string' } },
    notes: { type: 'array', items: { type: 'string' } }, verificationNotice: { type: 'string' },
    needsFollowUp: { type: 'boolean' }, followUpQuestion: { type: 'string' }, language: { type: 'string', enum: languages },
  },
  required: ['success', 'intent', 'reply', 'serviceTitle', 'explanation', 'steps', 'documents', 'notes', 'verificationNotice', 'needsFollowUp', 'followUpQuestion', 'language'],
}

export const formResponseSchema = {
  type: 'object',
  properties: {
    success: { type: 'boolean' }, intent: { type: 'string', enum: ['form_assistance'] },
    reply: { type: 'string' }, needsFollowUp: { type: 'boolean' }, followUpQuestion: { type: 'string' },
    fieldUpdates: { type: 'array', items: { type: 'object', properties: {
      fieldId: { type: 'string' },
      value: { type: 'string' }, sourceQuote: { type: 'string' },
    }, required: ['fieldId', 'value', 'sourceQuote'] } },
    language: { type: 'string', enum: languages },
  },
  required: ['success', 'intent', 'reply', 'needsFollowUp', 'followUpQuestion', 'fieldUpdates', 'language'],
}

export const formSchemaResponseSchema = {
  type: 'object',
  properties: {
    success: { type: 'boolean' },
    formTitle: { type: 'string' },
    fields: { type: 'array', items: { type: 'object', properties: {
      id: { type: 'string' }, label: { type: 'string' }, type: { type: 'string', enum: ['text', 'number', 'date', 'tel', 'textarea', 'select', 'radio', 'checkbox', 'address', 'signature', 'manual'] },
      required: { type: 'boolean' }, explanation: { type: 'string' }, section: { type: 'string' }, writingLanguage: { type: 'string' },
      location: { type: 'object', properties: { x: { type: 'number' }, y: { type: 'number' }, width: { type: 'number' }, height: { type: 'number' } }, required: ['x', 'y', 'width', 'height'] },
      options: { type: 'array', items: { type: 'string' } },
    }, required: ['id', 'label', 'type', 'required', 'explanation', 'options'] } },
  },
  required: ['success', 'formTitle', 'fields'],
}

export const documentResponseSchema = {
  type: 'object',
  properties: {
    success: { type: 'boolean' }, intent: { type: 'string', enum: ['document_explanation'] },
    reply: { type: 'string' }, summary: { type: 'string' },
    importantInformation: { type: 'array', items: { type: 'string' } },
    difficultTerms: { type: 'array', items: { type: 'object', properties: { term: { type: 'string' }, explanation: { type: 'string' } }, required: ['term', 'explanation'] } },
    datesAndDeadlines: { type: 'array', items: { type: 'string' } },
    actionsRequired: { type: 'array', items: { type: 'string' } },
    questionsToAsk: { type: 'array', items: { type: 'string' } },
    limitation: { type: 'string' }, needsFollowUp: { type: 'boolean' }, followUpQuestion: { type: 'string' },
    language: { type: 'string', enum: languages },
  },
  required: ['success', 'intent', 'reply', 'summary', 'importantInformation', 'difficultTerms', 'datesAndDeadlines', 'actionsRequired', 'questionsToAsk', 'limitation', 'needsFollowUp', 'followUpQuestion', 'language'],
}

export const multimodalDocumentResponseSchema = {
  type: 'object',
  properties: {
    success: { type: 'boolean' }, intent: { type: 'string', enum: ['document_explanation'] },
    reply: { type: 'string' }, summary: { type: 'string' }, extractedText: { type: 'string' },
    documentType: { type: 'string' }, purpose: { type: 'string' }, documentClassification: { type: 'string', enum: ['application', 'informational', 'correspondence', 'identity_document', 'other', 'unclear'] },
    requiredInformation: { type: 'array', items: { type: 'string' } }, missingInformation: { type: 'array', items: { type: 'string' } },
    importantInformation: { type: 'array', items: { type: 'string' } },
    difficultTerms: { type: 'array', items: { type: 'object', properties: { term: { type: 'string' }, explanation: { type: 'string' } }, required: ['term', 'explanation'] } },
    datesAndDeadlines: { type: 'array', items: { type: 'string' } },
    actionsRequired: { type: 'array', items: { type: 'string' } }, requiredDocuments: { type: 'array', items: { type: 'string' } },
    questionsToAsk: { type: 'array', items: { type: 'string' } },
    detectedFields: { type: 'array', items: { type: 'object', properties: {
      id: { type: 'string' }, label: { type: 'string' }, type: { type: 'string', enum: ['text', 'number', 'date', 'tel', 'textarea', 'select', 'radio', 'checkbox', 'address', 'attachment', 'signature'] },
      required: { type: 'boolean' }, explanation: { type: 'string' }, section: { type: 'string' }, writingLanguage: { type: 'string' },
      location: { type: 'object', properties: { x: { type: 'number' }, y: { type: 'number' }, width: { type: 'number' }, height: { type: 'number' } }, required: ['x', 'y', 'width', 'height'] },
      options: { type: 'array', items: { type: 'string' } },
    }, required: ['id', 'label', 'type', 'required', 'explanation', 'options'] } },
    limitation: { type: 'string' }, needsFollowUp: { type: 'boolean' }, followUpQuestion: { type: 'string' }, language: { type: 'string', enum: languages },
  },
  required: ['success', 'intent', 'reply', 'summary', 'extractedText', 'documentType', 'purpose', 'documentClassification', 'requiredInformation', 'missingInformation', 'importantInformation', 'difficultTerms', 'datesAndDeadlines', 'actionsRequired', 'requiredDocuments', 'questionsToAsk', 'detectedFields', 'limitation', 'needsFollowUp', 'followUpQuestion', 'language'],
}

export function isNonEmptyString(value) { return typeof value === 'string' && value.trim().length > 0 }
function isStringList(value) { return Array.isArray(value) && value.every(item => typeof item === 'string') }

export function validateAssistantResponse(value) {
  if (!value || value.success !== true || !intents.includes(value.intent) || !isNonEmptyString(value.reply)
    || typeof value.needsFollowUp !== 'boolean' || typeof value.followUpQuestion !== 'string'
    || !languages.includes(value.language)) return false
  if (value.needsFollowUp && !isNonEmptyString(value.followUpQuestion)) return false
  if (value.draft === null) return true
  const draft = value.draft
  return Boolean(draft && isNonEmptyString(draft.title) && isNonEmptyString(draft.content)
    && isStringList(draft.missingInformation) && isStringList(draft.warnings) && draft.editable === true)
}

export function validateComplaintResponse(value) {
  if (!value || value.success !== true || value.documentType !== 'complaint' || !intents.includes(value.intent)
    || !isNonEmptyString(value.reply) || typeof value.needsFollowUp !== 'boolean'
    || typeof value.followUpQuestion !== 'string' || !isNonEmptyString(value.title)
    || typeof value.content !== 'string' || !isStringList(value.missingInformation)
    || !isStringList(value.warnings) || value.editable !== true || !languages.includes(value.language)) return false
  if (value.needsFollowUp) return isNonEmptyString(value.followUpQuestion) && value.content === ''
  return value.content.length > 0
}
