import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AudioLines, Sparkles } from 'lucide-react'
import { Footer, Navbar, LanguageSelector, ChatMessageView, ChatInput, LoadingIndicator, ErrorMessage, ComplaintPreview } from './components'
import { requestAssistant, analyzeUploadedDocument, generateFormSchema, AssistantApiError } from './services/assistantApi'
import { inferTaskType } from './services/taskRouter.js'
import { useLanguage } from './hooks/useLanguage'
import { useSpeechRecognition } from './hooks/useSpeechRecognition'
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis'
import type { ChatMessage, ConversationTurn, GeneratedDraft, TaskType, View, FormSchema } from './types'
import type { Language } from './types'
import { languageConfig } from './utils/languages'
import { prepareDocumentFile } from './utils/documentFiles'
import HomeScreen from './components/HomeScreen'
import GovernmentGuidancePanel from './components/GovernmentGuidancePanel'
import VoiceGuidedForm from './components/VoiceGuidedForm'
import DocumentExplanationPanel from './components/DocumentExplanationPanel'
import type { AIMode } from './components/AIModeSwitch'
import AboutPage from './components/AboutPage'
import { createDemoAssistantResult, createDemoDocumentResult, createDemoFormSchema } from './services/demoMode'

const viewInfo: Record<Exclude<View, 'home'>, { title: string; desc: string; prompt: string }> = {
  assistant: { title: 'Your assistant', desc: 'Tell me what you need in your own words. You can change direction at any time.', prompt: 'I need help with…' },
  complaint: { title: 'Complaint letters', desc: 'Describe what happened. I’ll help prepare a clear draft for you to review.', prompt: 'What happened, and where?' },
  guidance: { title: 'Government services', desc: 'Tell me which service you need. We’ll work through the next steps together.', prompt: 'Which service do you need help with?' },
  form: { title: 'Voice-guided form filling', desc: 'Upload a paper form and I’ll explain each box, show what to write, and wait for you before moving on.', prompt: 'What form would you like help with?' },
  document: { title: 'Document assistant', desc: 'Upload a document or image and I’ll explain what it says in your language.', prompt: 'What would you like to know about this document?' },
}

export default function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const isAboutPage = location.pathname === '/about'
  const initialMode: AIMode = location.pathname === '/demo' ? 'demo' : 'live'
  const { language, setLanguage } = useLanguage()
  const [view, setView] = useState<View>('home')
  const [aiMode, setAIMode] = useState<AIMode>(initialMode)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [requestError, setRequestError] = useState('')
  const [draft, setDraft] = useState<(GeneratedDraft & { language: Language }) | null>(null)
  const [guidance, setGuidance] = useState<any>(null)
  const [documentText, setDocumentText] = useState('')
  const [documentResult, setDocumentResult] = useState<any>(null)
  const [documentFile, setDocumentFile] = useState<File | null>(null)
  const [autoAnalyzeForm, setAutoAnalyzeForm] = useState(false)
  const [fileLoading, setFileLoading] = useState(false)
  const [fileError, setFileError] = useState('')
  const [documentContext, setDocumentContext] = useState('')
  const [formSchema, setFormSchema] = useState<FormSchema | null>(null)
  const [formValues, setFormValues] = useState<Record<string, string>>({})
  const [formVoiceField, setFormVoiceField] = useState<string | null>(null)
  const [pendingVoiceAnswer, setPendingVoiceAnswer] = useState<{ fieldId: string; text: string } | null>(null)
  const [formCommand, setFormCommand] = useState<{ name: string; id: number } | null>(null)
  const [formCommandId, setFormCommandId] = useState(0)
  const sending = useRef(false)
  const aiModeRef = useRef<AIMode>(initialMode)
  const previousRequest = useRef<{ message: string; history: ConversationTurn[]; taskType: TaskType } | null>(null)
  const speechOutput = useSpeechSynthesis(language)
  const appendTranscript = useCallback((text: string) => {
    if (formVoiceField) {
      const command = text.toLocaleLowerCase().trim().replace(/[.!?]+$/g, '')
      const voiceCommand: Record<string, string> = { 'repeat': 'repeat instructions', 'repeat instructions': 'repeat instructions', 'explain this': 'explain this', 'i don’t understand': 'explain this', "i don't understand": 'explain this', 'next field': 'next', 'change my answer': 'change answer' }
      if (voiceCommand[command]) { const name = voiceCommand[command]; setFormCommandId(id => id + 1); setFormCommand({ name, id: formCommandId + 1 }) }
      else setPendingVoiceAnswer({ fieldId: formVoiceField, text })
      setFormVoiceField(null)
    } else setInput(value => value ? `${value} ${text}` : text)
  }, [formVoiceField, formCommandId])
  const speech = useSpeechRecognition(language, appendTranscript)
  const startVoice = () => { speechOutput.stop(); speech.toggle() }
  const changeLanguage = (value: Language) => { speech.reset(); speechOutput.stop(); setLanguage(value) }
  const changeAIMode = (mode: AIMode) => {
    aiModeRef.current = mode
    setAIMode(mode)
    navigate(mode === 'demo' ? '/demo' : '/live')
  }
  useEffect(() => {
    if (location.pathname !== '/demo' && location.pathname !== '/live' && location.pathname !== '/about') {
      navigate('/live', { replace: true })
      return
    }
    if (location.pathname === '/about') return
    const mode: AIMode = location.pathname === '/demo' ? 'demo' : 'live'
    aiModeRef.current = mode
    setAIMode(mode)
  }, [location.pathname, navigate])
  useEffect(() => {
    if (view === 'home') return
    const firstFrame = window.requestAnimationFrame(() => window.requestAnimationFrame(() => document.getElementById('active-workflow')?.scrollIntoView({ behavior: 'smooth', block: 'start' })))
    return () => window.cancelAnimationFrame(firstFrame)
  }, [view])

  const submitRequest = async (message: string, history: ConversationTurn[], taskType: TaskType, languageOverride: Language = language, appendUser = true, schemaOverride?: FormSchema, documentContextOverride?: string) => {
    if (sending.current || !message.trim()) return
    const clean = message.trim()
    sending.current = true
    setLoading(true); setRequestError('')
    previousRequest.current = { message: clean, history, taskType }
    if (appendUser) setMessages(current => [...current, { id: crypto.randomUUID(), role: 'user', text: clean, time: new Date() }])
    setInput('')
    try {
      let activeSchema = schemaOverride || formSchema
      if (taskType === 'form_assistance' && !activeSchema) {
        const backendLanguage = languageConfig[languageOverride].backendName
        activeSchema = aiModeRef.current === 'demo'
          ? createDemoFormSchema(backendLanguage, /bank|బ్యాంక్/i.test(clean) ? 'Sample bank application' : /government|ప్రభుత్వ/i.test(clean) ? 'Sample government application' : undefined)
          : await generateFormSchema({ message: clean, language: backendLanguage, documentContext })
        setFormSchema(activeSchema)
      }
      const request = {
        message: clean, language: languageConfig[languageOverride].backendName, conversationHistory: history.slice(-12), taskType,
        complaint: taskType === 'complaint', documentText: taskType === 'document_explanation' ? (documentContextOverride || documentContext || documentText) : undefined,
        formSchema: taskType === 'form_assistance' ? activeSchema || undefined : undefined,
        formValues: taskType === 'form_assistance' ? formValues : undefined,
        activeFieldId: taskType === 'form_assistance' ? formVoiceField || undefined : undefined,
      }
      let result = aiModeRef.current === 'demo'
        ? createDemoAssistantResult(request)
        : await requestAssistant(request)
      if (taskType === 'general' && ['application', 'form_assistance'].includes(result.intent)) {
        setView('form')
        const generatedSchema = aiModeRef.current === 'demo'
          ? createDemoFormSchema(languageConfig[languageOverride].backendName, /bank|బ్యాంక్/i.test(clean) ? 'Sample bank application' : 'Sample application form')
          : await generateFormSchema({ message: clean, language: languageConfig[languageOverride].backendName, documentContext })
        activeSchema = generatedSchema; setFormSchema(generatedSchema)
        result = aiModeRef.current === 'demo'
          ? createDemoAssistantResult({ ...request, taskType: 'form_assistance', formSchema: activeSchema })
          : await requestAssistant({ message: clean, language: languageConfig[languageOverride].backendName, conversationHistory: history.slice(-12), taskType: 'form_assistance', formSchema: activeSchema, documentText: documentContext || undefined })
      }
      if (taskType === 'general' && result.intent === 'government_guidance') setView('guidance')
      if (taskType === 'general' && result.intent === 'complaint') setView('complaint')
      if (taskType === 'general' && result.intent === 'document_explanation') setView('document')
      const followUp = result.needsFollowUp && result.followUpQuestion && !result.reply.includes(result.followUpQuestion) ? `\n\n${result.followUpQuestion}` : ''
      const reply = `${result.reply}${followUp}`
      setMessages(current => [...current, { id: crypto.randomUUID(), role: 'assistant', text: reply, time: new Date() }])
      speechOutput.speak(reply)
      const content = result.content || result.draft?.content || ''
      if (content) setDraft({ title: result.title || result.draft?.title || 'Application draft', content, language: languageOverride, missingInformation: result.missingInformation || result.draft?.missingInformation || [], warnings: result.warnings || result.draft?.warnings || [], editable: true })
      else setDraft(null)
      if (taskType === 'government_guidance') setGuidance(result)
      else if (result.intent === 'government_guidance') setGuidance({ serviceTitle: clean, explanation: result.reply, steps: [], documents: [], notes: [], verificationNotice: 'Confirm current requirements with the official service provider.' })
      if (taskType === 'document_explanation') setDocumentResult(result)
      else if (result.intent === 'document_explanation') setDocumentResult({ ...result, summary: result.reply, extractedText: '', importantInformation: [], difficultTerms: [], datesAndDeadlines: [], actionsRequired: [], questionsToAsk: [], limitation: 'This explanation is AI-generated. Confirm important details with the document issuer.' })
      if (taskType === 'form_assistance') for (const update of result.fieldUpdates || []) setFormValues(values => ({ ...values, [update.fieldId]: update.value }))
    } catch (error) {
      setRequestError(error instanceof AssistantApiError ? error.message : 'Could not get an assistant response. Please try again.')
      if (appendUser) setInput(current => current || clean)
    } finally { sending.current = false; setLoading(false) }
  }

  const taskFor = (target: View): TaskType => target === 'complaint' ? 'complaint' : target === 'guidance' ? 'government_guidance' : target === 'form' ? 'form_assistance' : target === 'document' ? 'document_explanation' : 'general'
  const send = () => {
    const clean = input.trim()
    if (!clean || sending.current) return
    const command = clean.toLowerCase().replace(/[.!?]+$/g, '').trim()
    if (/^(stop|stop speaking)$/.test(command)) { speechOutput.stop(); setInput(''); return }
    if (/^(repeat|repeat that|repeat the question)$/.test(command)) { if (view === 'form') { setFormCommandId(id => id + 1); setFormCommand({ name: 'repeat instructions', id: formCommandId + 1 }) } else { const previousReply = messages.filter(item => item.role === 'assistant').slice(-1)[0]?.text; speechOutput.replay(previousReply) } setInput(''); return }
    if (/^(read everything|read all|read the whole application)$/.test(command)) {
      if (view === 'form') { setFormCommandId(id => id + 1); setFormCommand({ name: 'read everything', id: formCommandId + 1 }) }
      else speechOutput.speak(messages.map(item => item.text).join('. '))
      setInput(''); return
    }
    if (/^(start over|clear conversation)$/.test(command)) { clearConversation(); setInput(''); return }
    if (view === 'form' && /^(next|next field|go back|back|previous field|repeat|repeat instructions|repeat question|explain this|i don’t understand|i don't understand|edit|change my answer|change answer|save draft|pause|download)$/.test(command)) {
      const name = ({ back: 'go back', 'previous field': 'go back', 'next field': 'next', repeat: 'repeat instructions', 'i don’t understand': 'explain this', "i don't understand": 'explain this', 'change my answer': 'change answer' } as Record<string, string>)[command] || command
      setFormCommandId(id => id + 1); setFormCommand({ name, id: formCommandId + 1 }); setInput(''); return
    }
    let task = taskFor(view)
    if (view === 'assistant' || view === 'home') {
      task = inferTaskType(clean)
      const nextView: View = task === 'complaint' ? 'complaint' : task === 'government_guidance' ? 'guidance' : task === 'form_assistance' ? 'form' : task === 'document_explanation' ? 'document' : 'assistant'
      setView(nextView)
    }
    speech.reset(); speechOutput.stop()
    void submitRequest(clean, messages.map(({ role, text }) => ({ role, content: text })), task)
  }
  const startTask = (target: View, prompt?: string) => {
    speech.reset(); speechOutput.stop(); setView(target)
    if (prompt) {
      const task = target === 'assistant' ? inferTaskType(prompt) : taskFor(target)
      const nextView: View = task === 'complaint' ? 'complaint' : task === 'government_guidance' ? 'guidance' : task === 'form_assistance' ? 'form' : task === 'document_explanation' ? 'document' : target
      setView(nextView)
      void submitRequest(prompt, messages.map(({ role, text }) => ({ role, content: text })), task)
    }
  }
  const clearConversation = () => {
    speech.reset(); speechOutput.stop(); setMessages([]); setInput(''); setDraft(null); setGuidance(null); setDocumentResult(null); setDocumentText(''); setDocumentContext(''); setDocumentFile(null); setFileError(''); setFormSchema(null); setFormValues({}); setFormVoiceField(null); setPendingVoiceAnswer(null); setFormCommand(null); setRequestError('')
  }
  const selectFile = async (file: File) => {
    try { const prepared = await prepareDocumentFile(file); setDocumentFile(prepared); setDocumentResult(null); setDocumentContext(''); setDocumentText(''); setFileError(''); setView('document'); setAutoAnalyzeForm(true) }
    catch (error) { setRequestError(error instanceof Error ? error.message : 'The selected file could not be used.') }
  }
  const selectDemoImageSample = async () => {
    changeAIMode('demo')
    try {
      const response = await fetch('/samples/cash-withdrawal-slip.webp')
      if (!response.ok) throw new Error('The sample image could not be loaded.')
      const image = await response.blob()
      await selectFile(new File([image], 'cash-withdrawal-slip.webp', { type: image.type || 'image/webp' }))
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'The sample image could not be loaded.')
    }
  }
  const analyzeFile = async (action: 'explain' | 'extract' | 'summarize' | 'translate' | 'identify_fields') => {
    if (!documentFile) return
    setFileLoading(true); setFileError('')
    try {
      if (action !== 'identify_fields') setMessages(current => [...current, { id: crypto.randomUUID(), role: 'user', text: `Attached document: ${documentFile.name}`, time: new Date() }])
      const result = aiModeRef.current === 'demo'
        ? createDemoDocumentResult(languageConfig[language].backendName, action)
        : await analyzeUploadedDocument({ file: documentFile, language: languageConfig[language].backendName, action })
      setDocumentResult(result)
      const context = aiModeRef.current === 'demo' ? '' : result.documentContext || result.extractedText || result.summary || ''
      setDocumentContext(context); setDocumentText(context)
      let detectedSchema: FormSchema | null = result.detectedFields?.length ? { formTitle: result.documentType ? `Fill in: ${result.documentType}` : 'Fields found in your document', language: languageConfig[language].backendName, fields: result.detectedFields as FormSchema['fields'], sensitiveFieldsOmitted: result.sensitiveFieldsOmitted, omittedSensitiveFields: result.omittedSensitiveFields } : null
      if (detectedSchema) setFormSchema(detectedSchema)
      const appearsToBeForm = result.documentClassification === 'application' || Boolean(detectedSchema)
      if (action === 'identify_fields' && appearsToBeForm && !detectedSchema && context.trim()) {
        detectedSchema = await generateFormSchema({ message: 'Prepare a guided fill-in workflow from the clearly visible fields in this uploaded blank form. Keep each original field and do not invent fields.', language: languageConfig[language].backendName, documentContext: context })
        detectedSchema.formTitle = result.documentType ? `Fill in: ${result.documentType}` : detectedSchema.formTitle
        detectedSchema.sensitiveFieldsOmitted = Boolean(detectedSchema.sensitiveFieldsOmitted || result.sensitiveFieldsOmitted)
        detectedSchema.omittedSensitiveFields = [...(detectedSchema.omittedSensitiveFields || []), ...(result.omittedSensitiveFields || [])]
        setFormSchema(detectedSchema)
      }
      if (action === 'identify_fields' && appearsToBeForm && detectedSchema) {
        setView('form')
        setFormValues({})
        return
      } else if (action === 'identify_fields' && appearsToBeForm) {
        setFileError('I could not read enough of this form to start filling it. Try a clearer photo with the full page visible.')
      }
      const reply = result.reply || result.summary || 'The document was analyzed.'
      setMessages(current => [...current, { id: crypto.randomUUID(), role: 'assistant', text: reply, time: new Date() }]); speechOutput.speak(reply)
    } catch (error) { setFileError(error instanceof Error ? error.message : 'The document could not be analyzed.') }
    finally { setFileLoading(false) }
  }
  useEffect(() => {
    if (!autoAnalyzeForm || view !== 'document' || !documentFile || fileLoading) return
    setAutoAnalyzeForm(false)
    void analyzeFile('identify_fields')
  }, [autoAnalyzeForm, view, documentFile, fileLoading])
  const regenerateDraft = (targetLanguage: Language) => {
    const previous = previousRequest.current
    if (previous) { changeLanguage(targetLanguage); void submitRequest(previous.message, previous.history, previous.taskType, targetLanguage, false) }
  }
  const translateMessage = async (text: string) => {
    if (sending.current) return
    sending.current = true; setLoading(true); setRequestError('')
    try {
      const result = aiModeRef.current === 'demo'
        ? createDemoAssistantResult({ message: 'Translate this response', language: languageConfig[language].backendName, taskType: 'general' })
        : await requestAssistant({ message: `Translate this assistant response into ${languageConfig[language].backendName}. Keep the meaning and do not add facts.\n\n${text}`, language: languageConfig[language].backendName, conversationHistory: [], taskType: 'general' })
      setMessages(current => [...current, { id: crypto.randomUUID(), role: 'assistant', text: result.reply, time: new Date() }]); speechOutput.speak(result.reply)
    } catch (error) { setRequestError(error instanceof AssistantApiError ? error.message : 'The message could not be translated right now.') }
    finally { sending.current = false; setLoading(false) }
  }
  const startFormFromDocument = () => {
    setView('form'); setInput('Help me fill out this document.');
    if (documentContext) void submitRequest('Help me fill out this document.', messages.map(({ role, text }) => ({ role, content: text })), 'form_assistance')
  }
  const analyzeDocumentText = () => {
    if (!documentText.trim()) { setRequestError('Paste document text before asking for an explanation.'); return }
    void submitRequest('Please explain the pasted document.', messages.map(({ role, text }) => ({ role, content: text })), 'document_explanation')
  }
  const explainFormFieldSimply = async (field: FormSchema['fields'][number]) => {
    try {
      const message = `Explain this field in very simple ${languageConfig[language].backendName}. Field label: ${field.label}. Current instruction: ${field.explanation || 'No instruction was detected.'}. Tell the person what this box means and what information to write. Use one short example only if it does not invent personal details. Do not ask them to tell you banking or identity numbers.`
      const result = aiModeRef.current === 'demo'
        ? createDemoAssistantResult({ message, language: languageConfig[language].backendName, taskType: 'form_assistance', formSchema: formSchema || undefined, activeFieldId: field.id })
        : await requestAssistant({ message, language: languageConfig[language].backendName, conversationHistory: [], taskType: 'form_assistance', formSchema: formSchema || undefined, activeFieldId: field.id })
      setMessages(current => [...current, { id: crypto.randomUUID(), role: 'assistant', text: result.reply, time: new Date() }]); speechOutput.speak(result.reply)
    } catch (error) { setRequestError(error instanceof AssistantApiError ? error.message : 'A simpler explanation is unavailable right now.') }
  }
  const translateFormAnswer = async (answer: string, targetLanguage: string, field: FormSchema['fields'][number]) => {
    if (aiModeRef.current === 'demo') {
      setRequestError('Demo Mode does not translate answers. Your original answer is unchanged; switch to Live AI to translate it.')
      return answer
    }
    const result = await requestAssistant({ message: `Convert this user-provided answer for writing on a form in ${targetLanguage}. Explanation language is ${languageConfig[language].backendName}; the final text must be in ${targetLanguage}. Field: ${field.label}. If the target is an Indian language and the answer is romanized, transliterate into that language's script when appropriate. Preserve pronunciation and all facts; keep names in their original spelling when they are already written in the required script. Do not add facts. Return only the answer text, no explanation. Answer: ${answer}`, language: languageConfig[language].backendName, conversationHistory: [], taskType: 'general' })
    return result.reply.trim()
  }

  const startDemoSample = (target: View, prompt: string, sampleLanguage: Language) => {
    changeAIMode('demo')
    if (language !== sampleLanguage) changeLanguage(sampleLanguage)
    speech.reset(); speechOutput.stop(); setView(target)
    void submitRequest(prompt, messages.map(({ role, text }) => ({ role, content: text })), taskFor(target), sampleLanguage)
  }

  const conversation = <>
    <div className="chat-body">{messages.length === 0 ? <div className="empty-state"><span className="empty-icon"><AudioLines size={24}/></span><h3>{view === 'form' ? 'Ask a question about this form' : 'We can work through this together'}</h3><p>{view === 'form' ? 'Your form guide and voice assistant work together. Ask what a field means or speak your answer.' : 'Speak or type in your own words. I will ask for any details needed to prepare your draft.'}</p></div> : messages.map(message => <ChatMessageView key={message.id} message={message} onRead={speechOutput.speak} onTranslate={translateMessage} onRegenerate={() => { const previous = previousRequest.current; if (previous) void submitRequest(previous.message, previous.history, previous.taskType, language, false) }}/>)}<div className="connection-note"><Sparkles size={14}/><span>AI responses can be incomplete. Check official requirements. GramaVoice prepares drafts and never submits them.</span></div></div>
    {loading && <LoadingIndicator/>}{draft && <ComplaintPreview complaint={draft.content} title={draft.title} language={draft.language} onRegenerate={regenerateDraft}/>}{requestError && <div className="request-error"><ErrorMessage message={requestError} onDismiss={() => setRequestError('')}/><button onClick={() => { const previous = previousRequest.current; if (previous) void submitRequest(previous.message, previous.history, previous.taskType, language, false) }}>Retry</button>{aiMode === 'live' && <button onClick={() => { changeAIMode('demo'); setView('home'); setRequestError('Demo Mode is ready. Choose a labeled sample below; your current answers remain available.') }}>Continue in Demo Mode</button>}</div>}
    {speechOutput.notice && <div className="voice-status" role="status">{speechOutput.notice}</div>}{speechOutput.state !== 'idle' && <div className="audio-controls"><button onClick={speechOutput.state === 'paused' ? speechOutput.resume : speechOutput.pause}>{speechOutput.state === 'paused' ? 'Resume audio' : 'Pause audio'}</button><button onClick={() => speechOutput.speakSlower()}>Speak slower</button><button onClick={() => speechOutput.replay()}>Repeat</button><button onClick={speechOutput.stop}>Stop speaking</button></div>}
    <div className="chat-compose"><ChatInput value={input} onChange={setInput} onSend={send} onMic={startVoice} voiceState={speech.state} voiceText={speech.statusText} interim={speech.interim} voiceError={speech.error} onRetry={speech.start} onCancel={() => speech.reset()} onClear={() => setInput('')}/><span className="compose-note">{view === 'home' ? '' : viewInfo[view].prompt} Avoid sensitive personal information.</span></div>
  </>

  return <>
    <Navbar view={view} setView={setView} language={language} onLanguage={changeLanguage} onClear={view === 'home' ? undefined : clearConversation} mode={aiMode} onModeChange={mode => { setView('home'); changeAIMode(mode) }} isAbout={isAboutPage} onAbout={() => navigate('/about')}/>
    {isAboutPage ? <AboutPage onModeChange={mode => { setView('home'); changeAIMode(mode) }}/> : <>
    <HomeScreen input={input} onInput={setInput} onSend={send} onVoice={startVoice} voiceState={speech.state} voiceText={speech.statusText} voiceError={speech.error} interim={speech.interim} onRetryVoice={speech.start} onCancelVoice={() => speech.reset()} onClearVoice={() => setInput('')} onTask={startTask} onFile={file => void selectFile(file)} error={view === 'home' ? requestError : ''} aiMode={aiMode} onAIModeChange={changeAIMode} onDemoSample={startDemoSample} onDemoImageSample={() => void selectDemoImageSample()}/>
    {view !== 'home' && <section className={`active-workflow section-shell ${view === 'form' ? 'form-active-workflow' : ''}`} id="active-workflow"><div className="active-workflow-heading"><div><span className="eyebrow"><AudioLines size={14}/> YOUR WORKSPACE {aiMode === 'demo' && <b className="demo-badge">DEMO MODE · SAMPLE RESPONSES</b>}</span><h2>{viewInfo[view].title}</h2><p>{viewInfo[view].desc}</p></div><div className="workspace-actions"><button className="secondary-button" onClick={() => setView('home')}>Back to this page</button></div></div>
      {view === 'form' ? <div className="form-workspace-grid">
        <section className="form-guide-card" aria-label="Guided form filling">{documentFile && <div className="source-document-note"><span>Filling from <b>{documentFile.name}</b></span><button onClick={() => setView('document')}>View original paper</button></div>}<VoiceGuidedForm values={formValues} onChange={(id, value) => setFormValues(values => ({ ...values, [id]: value }))} onVoiceStart={id => { setPendingVoiceAnswer(null); setFormVoiceField(id); startVoice() }} onCancel={() => setView('home')} onRead={speechOutput.speak} schema={formSchema} command={formCommand} language={language} file={documentFile} onUploadFile={file => void selectFile(file)} loading={loading || fileLoading} error={requestError || fileError} onRetry={() => { const previous = previousRequest.current; if (previous) void submitRequest(previous.message, previous.history, previous.taskType, language, false) }} onExplainSimple={explainFormFieldSimply} onTranslateAnswer={translateFormAnswer} pendingVoiceAnswer={pendingVoiceAnswer} onConfirmVoiceAnswer={() => { if (pendingVoiceAnswer) setFormValues(values => ({ ...values, [pendingVoiceAnswer.fieldId]: pendingVoiceAnswer.text })); setPendingVoiceAnswer(null) }} onCancelVoiceAnswer={() => setPendingVoiceAnswer(null)} onRepeatVoiceAnswer={() => { if (pendingVoiceAnswer) { setFormVoiceField(pendingVoiceAnswer.fieldId); setPendingVoiceAnswer(null); startVoice() } }}/></section>
      </div> : <section className="chat-panel"><div className="chat-top"><div><span className="assistant-mark"><AudioLines size={18}/></span><span><b>GramaVoice AI</b><small>{speechOutput.state === 'speaking' ? 'Speaking' : 'Ready to help'}</small></span></div><div className="chat-tools"><LanguageSelector language={language} onChange={changeLanguage}/><button className="clear-chat" onClick={clearConversation}>Clear</button></div></div>
        {view === 'guidance' && <GovernmentGuidancePanel guidance={guidance} language={language} onRead={speechOutput.speak} onAsk={question => void submitRequest(question, messages.map(({ role, text }) => ({ role, content: text })), 'government_guidance')}/>}
        {view === 'document' && <DocumentExplanationPanel text={documentText} onTextChange={setDocumentText} result={documentResult} language={language} onAnalyze={analyzeDocumentText} onRead={speechOutput.speak} onAsk={question => void submitRequest(question, messages.map(({ role, text }) => ({ role, content: text })), 'document_explanation')} loading={loading} error={requestError} file={documentFile} onFileChange={file => { setDocumentFile(file); setDocumentText(''); setAutoAnalyzeForm(false); if (file) { setDocumentResult(null); setDocumentContext('') } }} onAnalyzeFile={analyzeFile} fileLoading={fileLoading} fileError={fileError} onGenerateComplaint={() => startTask('complaint', `Please help me write a complaint based on this document: ${documentContext.slice(0, 2500)}`)} onUseDetectedFields={startFormFromDocument}/>}
        {conversation}
      </section>}
    </section>}
    </>}
    <Footer/>
  </>
}
