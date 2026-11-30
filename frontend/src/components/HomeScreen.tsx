import { useRef, useState } from 'react'
import { AudioLines, Camera, ChevronRight, FileText, ImagePlus, Landmark, MessageCircle, Mic, ShieldCheck, Sparkles, Volume2 } from 'lucide-react'
import type { View } from '../types'
import type { VoiceState } from '../hooks/useSpeechRecognition'
import { VoiceStatus } from './index'
import type { AIMode } from './AIModeSwitch'
import type { Language } from '../types'

const suggested = [
  'Help me open a bank account',
  'Explain this document',
  'Help me apply for a government scheme',
  'Write a complaint about my village road',
  'Help me fill out this application',
]

const tasks: { title: string; detail: string; icon: typeof Landmark; view: View; prompt: string }[] = [
  { title: 'Fill out a form', detail: 'One question at a time, in your language', icon: FileText, view: 'form', prompt: 'Help me fill out an application form.' },
  { title: 'Bank applications', detail: 'Letters, requests and KYC guidance', icon: Landmark, view: 'form', prompt: 'Help me with a bank application.' },
  { title: 'Government services', detail: 'Schemes, certificates and next steps', icon: Landmark, view: 'guidance', prompt: 'Help me apply for a government service.' },
  { title: 'Complaint letters', detail: 'Make a concern clear and respectful', icon: FileText, view: 'complaint', prompt: 'Help me write a complaint.' },
  { title: 'Document explanation', detail: 'Understand a letter, notice or PDF', icon: FileText, view: 'document', prompt: 'Explain a document for me.' },
  { title: 'Personal requests', detail: 'Letters, messages and everyday tasks', icon: MessageCircle, view: 'assistant', prompt: 'I have a personal request.' },
]

export default function HomeScreen({ input, onInput, onSend, onVoice, voiceState, voiceText, voiceError, interim, onRetryVoice, onCancelVoice, onClearVoice, onTask, onFile, error, aiMode, onAIModeChange, onDemoSample, onDemoImageSample }: {
  input: string; onInput: (value: string) => void; onSend: () => void
  onVoice: () => void; voiceState: VoiceState; voiceText: string; voiceError: string; interim: string; onRetryVoice: () => void; onCancelVoice: () => void; onClearVoice: () => void
  onTask: (view: View, prompt?: string) => void; onFile: (file: File) => void; error: string
  aiMode: AIMode; onAIModeChange: (mode: AIMode) => void
  onDemoSample: (view: View, prompt: string, language: Language) => void
  onDemoImageSample: () => void
}) {
  const pdfRef = useRef<HTMLInputElement>(null)
  const imageRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLInputElement>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const choose = (file?: File) => { if (file) { onAIModeChange('live'); onFile(file) } }
  const startLiveTask = (view: View, prompt: string) => { onAIModeChange('live'); onTask(view, prompt) }
  return <main className="home-v2">
    <section className="home-v2-shell">
      <div className="home-v2-topline"><span className="home-v2-tag"><span className="home-v2-live"/> Your voice. Your access.</span><div className="home-v2-language"><button className="settings-button" aria-expanded={settingsOpen} onClick={() => setSettingsOpen(value => !value)}><Sparkles size={16}/> Settings</button>{settingsOpen && <div className="settings-popover"><b>Privacy and voice</b><p>Your message or document is sent to AI only when you submit it. Drafts stay in this browser unless you choose Save.</p><span><ShieldCheck size={15}/> Never enter PINs, passwords or OTPs.</span><button onClick={() => setSettingsOpen(false)}>Done</button></div>}</div></div>
      <div className="home-v2-heading"><span className="home-v2-kicker"><AudioLines size={15}/> GRAMAVOICE AI</span><h1>Your voice. Your language. Your next step.</h1><p>Understand forms, documents and digital services — one simple step at a time.</p></div>
      <section className="home-v2-assist" aria-label="Start a request">
        <div className="home-v2-mic-wrap"><button id="home-voice-button" className={`home-v2-mic ${voiceState === 'listening' ? 'is-listening' : ''}`} onClick={onVoice} aria-label={voiceState === 'listening' ? 'Stop speaking' : 'Tap to speak'}><Mic size={30}/></button><b>{voiceState === 'listening' ? 'Listening…' : voiceState === 'processing' || voiceState === 'requesting' ? 'Getting ready…' : 'Tap to speak'}</b><span>Speak naturally in your language</span></div>
        <div className="home-v2-input"><textarea rows={2} value={input} onChange={event => onInput(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); onSend() } }} placeholder="Type your message here…" aria-label="Type your message"/><button className="home-v2-send" onClick={onSend} disabled={!input.trim()}><span>Send message</span><ChevronRight size={17}/></button></div>
        <VoiceStatus state={voiceState} text={voiceText} interim={interim} error={voiceError} onRetry={onRetryVoice} onCancel={onCancelVoice} onClear={onClearVoice}/>
      </section>
      {aiMode === 'live' && <section className="live-ai-section" aria-label="Live AI assistance">
        <div className="live-ai-heading"><div><span className="live-ai-badge">LIVE AI</span><h2>Real assistance with Gemini</h2><p>Upload your own document or choose a service for personalized help.</p></div></div>
        <button className="home-form-cta" onClick={() => { onAIModeChange('live'); formRef.current?.click() }}><span className="home-form-cta-icon"><FileText size={21}/></span><span><b>Help me fill out a form</b><small>Upload your form. I’ll explain every box in your language and tell you what to write.</small></span><ChevronRight size={19}/></button>
        <div className="home-v2-upload-row"><button onClick={() => pdfRef.current?.click()}><FileText size={18}/><span><b>Upload PDF</b><small>Forms and letters</small></span></button><button onClick={() => cameraRef.current?.click()}><Camera size={18}/><span><b>Take a photo</b><small>Use your camera</small></span></button><button onClick={() => imageRef.current?.click()}><ImagePlus size={18}/><span><b>Upload image</b><small>JPG, PNG or WEBP</small></span></button><input ref={formRef} hidden type="file" accept="application/pdf,image/jpeg,image/png,image/webp,.pdf,.jpg,.jpeg,.png,.webp" onChange={event => { choose(event.target.files?.[0]); event.target.value = '' }}/><input ref={pdfRef} hidden type="file" accept="application/pdf,.pdf" onChange={event => { choose(event.target.files?.[0]); event.target.value = '' }}/><input ref={imageRef} hidden type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" onChange={event => { choose(event.target.files?.[0]); event.target.value = '' }}/><input ref={cameraRef} hidden type="file" accept="image/*" capture="environment" onChange={event => { choose(event.target.files?.[0]); event.target.value = '' }}/></div>
        <p className="home-v2-privacy"><ShieldCheck size={14}/> Your document is processed for this request and is not saved by GramaVoice.</p>
        <div className="home-v2-section-title"><div><span>LIVE AI SERVICES</span><h2>Choose a task, or just tell me</h2></div></div>
        <section id="home-tasks" className="home-v2-tasks" aria-label="Live AI task categories">{tasks.map(task => <button key={task.title} className="home-v2-task" onClick={() => startLiveTask(task.view, task.prompt)}><span className="home-v2-task-icon"><task.icon size={20}/></span><span><b>{task.title}</b><small>{task.detail}</small></span><ChevronRight size={17}/></button>)}</section>
      </section>}
      {error && <p className="home-v2-error" role="alert">{error}</p>}
      {aiMode === 'demo' && <section className="demo-samples" aria-label="Demo Mode sample demonstrations"><div><span className="demo-badge">DEMO MODE</span><h2>Try a sample demonstration</h2><p>Runs locally without Gemini. Sample responses are clearly marked and do not analyze uploaded files.</p></div><div className="demo-sample-buttons">
        <button onClick={() => onDemoSample('form', 'Show me how to fill a sample form in Telugu.', 'te')}>Telugu voice-guided form</button>
        <button onClick={() => onDemoSample('form', 'Show me how to fill a sample form in English.', 'en')}>English voice-guided form</button>
        <button onClick={() => onDemoSample('form', 'Guide me through a sample bank application.', 'en')}>Bank application guidance</button>
        <button onClick={() => onDemoSample('guidance', 'Show a sample government application guide.', 'en')}>Government application guidance</button>
        <button onClick={() => onDemoSample('complaint', 'Show me a sample complaint letter.', 'en')}>Complaint letter generation</button>
        <button onClick={() => onDemoSample('document', 'Show me a sample document explanation.', 'en')}>Document explanation</button>
        <button className="demo-image-sample" onClick={onDemoImageSample}><img src="/samples/cash-withdrawal-slip.webp" alt=""/><span><b>Cash withdrawal slip</b><small>Try this sample image</small></span></button>
      </div></section>}
      {aiMode === 'live' && <section className="home-v2-suggestions"><h2>Try asking</h2><div>{suggested.map(prompt => <button key={prompt} onClick={() => { onAIModeChange('live'); onInput(prompt); onTask('assistant', prompt) }}><span>“{prompt}”</span><ChevronRight size={15}/></button>)}</div></section>}
      <div className="home-v2-safety"><span className="home-v2-safety-icon"><ShieldCheck size={17}/></span><span><b>Your information stays yours</b><small>We only prepare drafts. Nothing is submitted to a bank or government office.</small></span><Volume2 size={17}/></div>
    </section>
  </main>
}
