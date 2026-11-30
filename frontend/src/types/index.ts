export type Language = 'en' | 'te' | 'hi' | 'ta' | 'kn' | 'ml'
export type LanguageName = 'English' | 'Telugu' | 'Hindi' | 'Tamil' | 'Kannada' | 'Malayalam'
export type View = 'home' | 'assistant' | 'complaint' | 'guidance' | 'form' | 'document'
export type ChatMessage = { id: string; role: 'user' | 'assistant'; text: string; time: Date }
export type TaskType = 'general' | 'complaint' | 'application' | 'email' | 'government_guidance' | 'form_assistance' | 'document_explanation'
export type ConversationTurn = { role: 'user' | 'assistant'; content: string }
export type GeneratedDraft = { title: string; content: string; missingInformation: string[]; warnings: string[]; editable: true }
export type AssistantResult = {
  success: true; intent: string; reply: string; needsFollowUp: boolean; followUpQuestion: string
  draft?: GeneratedDraft | null; title?: string; content?: string
  missingInformation?: string[]; warnings?: string[]; editable?: true; language: LanguageName
  serviceTitle?: string; explanation?: string; steps?: string[]; documents?: string[]; notes?: string[]; verificationNotice?: string
  fieldUpdates?: Array<{ fieldId: string; value: string }>
  summary?: string; importantInformation?: string[]; difficultTerms?: Array<{ term: string; explanation: string }>
  documentType?: string; purpose?: string; documentClassification?: 'application' | 'informational' | 'correspondence' | 'identity_document' | 'other' | 'unclear'
  requiredInformation?: string[]; safetyNotice?: string; sensitiveFieldsOmitted?: boolean; omittedSensitiveFields?: string[]
  datesAndDeadlines?: string[]; actionsRequired?: string[]; questionsToAsk?: string[]; limitation?: string
  requiredDocuments?: string[]; sourceType?: 'pdf' | 'image' | 'text'
  extractedText?: string; documentContext?: string
  detectedFields?: FormField[]
}

export type FormField = { id: string; label: string; type: 'text' | 'number' | 'date' | 'tel' | 'textarea' | 'select' | 'radio' | 'checkbox' | 'address' | 'attachment' | 'signature' | 'manual'; required: boolean; explanation?: string; example?: string; options?: string[]; section?: string; writingLanguage?: string; location?: { x: number; y: number; width: number; height: number } }
export type FormSchema = { formTitle: string; language: LanguageName; fields: FormField[]; sensitiveFieldsOmitted?: boolean; omittedSensitiveFields?: string[] }
