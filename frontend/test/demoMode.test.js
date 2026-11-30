import test from 'node:test'
import assert from 'node:assert/strict'
import { createDemoAssistantResult, createDemoDocumentResult, createDemoFormSchema } from '../src/services/demoMode.ts'

test('Demo Mode gives Telugu and English voice-guided name instructions', () => {
  const teluguSchema = createDemoFormSchema('Telugu')
  const englishSchema = createDemoFormSchema('English')
  const telugu = createDemoAssistantResult({ message: 'Start the sample form.', language: 'Telugu', taskType: 'form_assistance', formSchema: teluguSchema })
  const english = createDemoAssistantResult({ message: 'Start the sample form.', language: 'English', taskType: 'form_assistance', formSchema: englishSchema })

  assert.match(telugu.reply, /ఇక్కడ మీ పూర్తి పేరు రాయాలి\. మీ పేరు చెప్పండి\./)
  assert.match(english.reply, /Write your full name in this field\. Tell me your name\./)
})

test('Demo Mode provides local samples for guidance and complaint drafting', () => {
  const guidance = createDemoAssistantResult({ message: 'Sample government application.', language: 'English', taskType: 'government_guidance' })
  const complaint = createDemoAssistantResult({ message: 'Sample complaint.', language: 'English', taskType: 'complaint' })

  assert.match(guidance.reply, /Demo Mode sample/)
  assert.ok(guidance.steps?.length)
  assert.match(complaint.content || '', /\[location\]/)
  assert.match(complaint.reply, /Demo Mode sample/)
})

test('Demo Mode makes clear that uploaded documents are not read or classified', () => {
  const result = createDemoDocumentResult('English', 'identify_fields')

  assert.match(result.reply, /not read/)
  assert.equal(result.detectedFields, undefined)
  assert.equal(result.extractedText, undefined)
  assert.equal(result.documentContext, undefined)
  assert.equal(result.documentClassification, 'unclear')
})
