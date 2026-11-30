import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Copy, Download, Mic, Printer, Save } from 'lucide-react'
import type { FormSchema } from '../types'
import type { Language } from '../types'

type Field = FormSchema['fields'][number]

const storageKey = 'gramavoice-form-draft'

export default function FormWizard({ values, onChange, onVoiceStart, onCancel, onRead, onSchemaRestore, schema, command, language = 'en' }: {
  values: Record<string, string>; onChange: (id: string, value: string) => void
  onVoiceStart: (id: string) => void; onCancel: () => void; onRead: (text: string) => void; onSchemaRestore: (schema: FormSchema | null) => void
  schema: FormSchema | null; command?: { name: string; id: number } | null; language?: Language
}) {
  const fields: Field[] = schema?.fields || []
  const title = schema?.formTitle || 'Application draft'
  const whatToWrite: Record<Language, string> = { en: 'What to write:', te: 'ఏమి రాయాలి:', hi: 'यह लिखें:', ta: 'எழுத வேண்டியது:', kn: 'ಇದನ್ನು ಬರೆಯಿರಿ:', ml: 'എഴുതേണ്ടത്:' }
  const guidance: Record<Language, string> = { en: 'I’ll guide you one field at a time. Write each answer on the matching line of your paper form.', te: 'ప్రతి ఖాళీని ఒక్కొక్కటిగా నింపడానికి సహాయం చేస్తాను. మీ పేపర్ ఫారమ్‌లో సరైన చోట సమాధానం రాయండి.', hi: 'मैं हर खाने को एक-एक करके भरने में मदद करूँगा। हर जवाब अपने कागज़ी फ़ॉर्म के सही खाने में लिखें।', ta: 'ஒவ்வொரு கட்டத்தையும் நிரப்ப உதவுகிறேன். உங்கள் காகிதப் படிவத்தில் சரியான இடத்தில் பதிலை எழுதுங்கள்.', kn: 'ಪ್ರತಿ ಖಾಲಿ ಜಾಗವನ್ನು ಒಂದೊಂದಾಗಿ ತುಂಬಲು ಸಹಾಯ ಮಾಡುತ್ತೇನೆ. ನಿಮ್ಮ ಕಾಗದದ ಫಾರ್ಮ್‌ನ ಸರಿಯಾದ ಜಾಗದಲ್ಲಿ ಉತ್ತರ ಬರೆಯಿರಿ.', ml: 'ഓരോ ഭാഗവും ഓരോന്നായി പൂരിപ്പിക്കാൻ സഹായിക്കാം. നിങ്ങളുടെ പേപ്പർ ഫോമിലെ ശരിയായ ഇടത്ത് ഉത്തരം എഴുതുക.' }
  const [step, setStep] = useState(0); const [review, setReview] = useState(false); const [error, setError] = useState(''); const [copied, setCopied] = useState(false); const [saved, setSaved] = useState(false)
  const [hasDraft, setHasDraft] = useState(() => { try { return Boolean(sessionStorage.getItem(storageKey)) } catch { return false } })
  const current = fields[Math.min(step, fields.length - 1)]
  const completeCount = fields.filter(field => Boolean(values[field.id]?.trim())).length
  const requiredFields = fields.filter(field => field.required)
  const requiredCompleteCount = requiredFields.filter(field => Boolean(values[field.id]?.trim())).length
  const output = fields.filter(field => values[field.id]?.trim()).map(field => `${field.label}: ${values[field.id].trim()}`).join('\n')
  const validate = (field: Field) => {
    const value = values[field.id]?.trim() ?? ''
    if (field.required && !value) return 'Please enter this information.'
    if (field.type === 'tel' && value && !/^(?:[+\d][\d ()+-]{6,18}|[^\s@]+@[^\s@]+\.[^\s@]+)$/.test(value)) return 'Enter a valid phone number or email.'
    return ''
  }
  const readField = (field: Field) => onRead(`${field.label}. ${field.explanation || ''}`.trim())
  const next = () => { const issue = validate(current); if (issue) { setError(issue); onRead(issue); return } setError(''); if (step >= fields.length - 1) setReview(true); else { setStep(step + 1); readField(fields[step + 1]) } }
  const save = () => { try { sessionStorage.setItem(storageKey, JSON.stringify({ values, schema, savedAt: Date.now() })); setHasDraft(true); setSaved(true); setTimeout(() => setSaved(false), 2500) } catch { setError('Draft could not be saved in this browser session.') } }
  const resume = () => { try { const data = JSON.parse(sessionStorage.getItem(storageKey) || '{}'); if (data.schema?.fields && data.schema.fields.length <= 30 && data.schema.fields.every((field: Field) => /^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(field.id) && ['text','number','date','tel','textarea','select','radio','checkbox','address','attachment'].includes(field.type))) onSchemaRestore(data.schema); for (const [id, value] of Object.entries(data.values || {})) if (typeof value === 'string') onChange(id, value); setStep(0); setReview(false); setHasDraft(false) } catch { setError('The saved draft could not be read.') } }
  const download = () => { const blob = new Blob([`${title}\n\n${output}\n\nDraft created with GramaVoice. Not submitted to any government office.`], { type: 'text/plain;charset=utf-8' }); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'gramavoice-application-draft.txt'; link.click(); URL.revokeObjectURL(link.href) }
  const copy = async () => { try { await navigator.clipboard.writeText(output); setCopied(true) } catch { setError('Copy is unavailable in this browser. Use Download or Print.') } }
  const lastCommand = useRef(0)
  useEffect(() => {
    if (!command || command.id === lastCommand.current) return
    lastCommand.current = command.id
    if (command.name === 'next') next()
    else if (command.name === 'go back') { setError(''); if (review) setReview(false); else setStep(value => Math.max(0, value - 1)) }
    else if (command.name === 'repeat question' && current) readField(current)
    else if (command.name === 'read everything') onRead(`${title}. ${output}`)
    else if (command.name === 'edit' || command.name === 'change answer') setReview(false)
    else if (command.name === 'save draft' || command.name === 'pause') save()
    else if (command.name === 'download') download()
  }, [command])
  const renderControl = (field: Field) => {
    const value = values[field.id] ?? ''
    if (field.type === 'select') return <select id={`field-${field.id}`} value={value} onChange={event => onChange(field.id, event.target.value)}><option value="">Choose an option</option>{(field.options || []).map(option => <option key={option}>{option}</option>)}</select>
    if (field.type === 'radio') return <div className="schema-options">{(field.options || []).map(option => <label key={option}><input type="radio" name={field.id} checked={value === option} onChange={() => onChange(field.id, option)} />{option}</label>)}</div>
    if (field.type === 'checkbox') return <div className="schema-options">{(field.options || []).map(option => { const selected = value.split('|').filter(Boolean); return <label key={option}><input type="checkbox" checked={selected.includes(option)} onChange={event => onChange(field.id, event.target.checked ? [...selected, option].join('|') : selected.filter(item => item !== option).join('|'))} />{option}</label> })}</div>
    if (field.type === 'textarea' || field.type === 'address') return <textarea id={`field-${field.id}`} rows={4} value={value} onChange={event => onChange(field.id, event.target.value)} />
    if (field.type === 'attachment') return <input id={`field-${field.id}`} type="file" onChange={event => onChange(field.id, event.target.files?.[0]?.name || '')} />
    return <input id={`field-${field.id}`} type={['number','date','tel'].includes(field.type) ? field.type : 'text'} value={value} onChange={event => onChange(field.id, event.target.value)} />
  }
  if (!fields.length) return <section className="workflow-panel"><div className="workflow-kicker">DYNAMIC APPLICATION</div><h2>Tell me which application you need</h2><p>Describe the bank or public service application in the message box below. I will prepare relevant questions instead of showing a fixed form.</p></section>
  if (review) return <section className="workflow-panel" aria-labelledby="form-review-title"><div className="workflow-kicker">DRAFT · NOT SUBMITTED</div><h2 id="form-review-title">Review your details</h2><p>Check every answer. You can edit any field before downloading this draft.</p><dl className="form-review">{fields.map((field, index) => <div key={field.id}><dt>{field.label}{field.required ? ' *' : ''}</dt><dd>{values[field.id] || 'Not provided'}</dd><button className="text-button" onClick={() => { setStep(index); setReview(false) }}>Edit</button></div>)}</dl><div className="wizard-actions"><button className="secondary-button" onClick={() => onRead(`${title}. ${output}`)}><Mic size={16}/> Read application</button><button className="secondary-button" onClick={copy}><Copy size={15}/>{copied ? 'Copied' : 'Copy details'}</button><button className="secondary-button" onClick={download}><Download size={15}/> Download draft</button><button className="secondary-button" onClick={() => window.print()}><Printer size={15}/> Print / save PDF</button><button className="secondary-button" onClick={save}><Save size={15}/>{saved ? 'Saved' : 'Save draft'}</button><button className="secondary-button" onClick={onCancel}>Close</button><span className="workflow-done"><Check size={16}/>Review complete</span></div><p className="verification-notice">This is a structured draft based on your answers. The original uploaded PDF has not been changed or filled.</p></section>
  return <section className="workflow-panel" aria-labelledby="form-wizard-title"><div className="workflow-kicker">DRAFT FORM · NEVER SUBMITTED</div><h2 id="form-wizard-title">{title}</h2><p>{guidance[language]}</p>{schema?.sensitiveFieldsOmitted && <p className="verification-notice">For your safety, sensitive banking and identity numbers are not collected here. Complete them directly on the paper{schema.omittedSensitiveFields?.length ? `: ${schema.omittedSensitiveFields.join(', ')}` : ''}.</p>}{hasDraft && <div className="saved-draft-actions"><button className="secondary-button" onClick={resume}>Resume saved draft</button><button className="text-button" onClick={() => { try { sessionStorage.removeItem(storageKey); setHasDraft(false) } catch { setError('Saved draft could not be removed.') } }}>Delete saved draft</button></div>}<div className="form-progress" role="progressbar" aria-label="Required fields complete" aria-valuemin={0} aria-valuemax={requiredFields.length} aria-valuenow={requiredCompleteCount}><span style={{ width: `${requiredFields.length ? requiredCompleteCount / requiredFields.length * 100 : 100}%` }} /></div><div className="form-progress-label">{requiredCompleteCount} of {requiredFields.length} required details complete · Question {step + 1} of {fields.length}</div><div className="form-field-step"><label htmlFor={`field-${current.id}`}>{current.label}{current.required ? ' *' : ''}</label><p className="field-instruction"><b>{whatToWrite[language]}</b> {current.explanation || 'Enter the information requested by the field above.'}</p>{renderControl(current)}<button className="field-voice" onClick={() => onVoiceStart(current.id)}><Mic size={16}/>Speak this answer</button><button className="text-button" onClick={() => readField(current)}><Mic size={15}/> Repeat question</button>{error && <div className="form-validation" role="alert">{error}</div>}</div>{completeCount > 0 && <details className="form-completed"><summary>{completeCount} completed {completeCount === 1 ? 'field' : 'fields'} · Review or edit</summary><dl className="form-review">{fields.map((field, index) => values[field.id]?.trim() ? <div key={field.id}><dt>{field.label}</dt><dd>{values[field.id]}</dd><button className="text-button" onClick={() => { setStep(index); setReview(false) }}>Edit</button></div> : null)}</dl></details>}<div className="wizard-actions">{step > 0 && <button className="secondary-button" onClick={() => { setError(''); setStep(step - 1); readField(fields[step - 1]) }}><ArrowLeft size={16}/>Go back</button>}{!current.required && step < fields.length - 1 && <button className="secondary-button" onClick={() => { setError(''); setStep(step + 1); readField(fields[step + 1]) }}>Skip optional</button>}<button className="secondary-button" onClick={save}><Save size={15}/>{saved ? 'Draft saved' : 'Save draft'}</button><button className="secondary-button" onClick={onCancel}>Close</button><button className="primary-button" onClick={next}>{step === fields.length - 1 ? 'Review application' : 'Next'}<ArrowRight size={16}/></button></div></section>
}
