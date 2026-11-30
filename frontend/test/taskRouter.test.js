import test from 'node:test'
import assert from 'node:assert/strict'
import { inferTaskType } from '../src/services/taskRouter.js'

test('routes English requests to the matching workflow', () => {
  assert.equal(inferTaskType('I want to complain about garbage collection.'), 'complaint')
  assert.equal(inferTaskType('How can I apply for a birth certificate?'), 'government_guidance')
  assert.equal(inferTaskType('Help me fill out this form.'), 'form_assistance')
  assert.equal(inferTaskType('Explain this letter.'), 'document_explanation')
})

test('routes common bank and scheme requests to the right workflow', () => {
  assert.equal(inferTaskType('I want to open a bank account.'), 'form_assistance')
  assert.equal(inferTaskType('Help me apply for a pension scheme.'), 'form_assistance')
  assert.equal(inferTaskType('Write a complaint about my village road.'), 'complaint')
})

test('routes Telugu requests by the words people use for forms and documents', () => {
  assert.equal(inferTaskType('\u0c2b\u0c3f\u0c30\u0c4d\u0c2f\u0c3e\u0c26\u0c41'), 'complaint')
  assert.equal(inferTaskType('\u0c26\u0c30\u0c16\u0c3e\u0c38\u0c4d\u0c24\u0c41'), 'government_guidance')
  assert.equal(inferTaskType('\u0c2b\u0c3e\u0c30\u0c02'), 'form_assistance')
  assert.equal(inferTaskType('\u0c35\u0c3f\u0c35\u0c30\u0c3f\u0c02\u0c1a'), 'document_explanation')
})

test('keeps unclear requests in the general assistant', () => {
  assert.equal(inferTaskType('I need help.'), 'general')
  assert.equal(inferTaskType(''), 'general')
})
