import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, FileText, Globe2, Mic, RotateCcw, Volume2 } from 'lucide-react'
import type { FormField, FormSchema, Language, LanguageName } from '../types'
import { languageConfig } from '../utils/languages'

const languageNames: LanguageName[] = ['English', 'Telugu', 'Hindi', 'Tamil', 'Kannada', 'Malayalam']
const copy: Record<Language, Record<string, string>> = {
  en: { title: 'Voice-guided form filling', helper: 'I’ll explain one box at a time. You decide when to continue.', write: 'What to write on your form', answer: 'Your answer', target: 'Writing language', repeat: 'Repeat instructions', simple: 'I don’t understand', listenAnswer: 'Hear answer', previous: 'Previous', next: 'Next field', manual: 'Write this directly on your paper. Do not say or type it here.', signature: 'Sign inside this area. Write your signature, not your name.', noLocation: 'The field was detected, but its exact position could not be highlighted.', progress: 'Field', of: 'of', microphone: 'Speak answer', convert: 'Convert answer', converting: 'Converting…', type: 'Type your answer if speaking is unavailable.', review: 'Review answers', completed: 'You have reached the last field. Review your answers when ready.', section: 'Section' },
  te: { title: 'మాటలతో ఫారమ్ నింపే సహాయం', helper: 'ఒక్కో గడిని వివరిస్తాను. తర్వాతికి వెళ్లేది మీరే నిర్ణయించండి.', write: 'ఫారమ్‌లో ఏమి రాయాలి', answer: 'మీ సమాధానం', target: 'ఫారమ్ రాయాల్సిన భాష', repeat: 'సూచన మళ్లీ వినండి', simple: 'నాకు అర్థం కాలేదు', listenAnswer: 'సమాధానం వినండి', previous: 'మునుపటి గడి', next: 'తదుపరి గడి', manual: 'దీన్ని మీ పేపర్‌పై నేరుగా రాయండి. ఇక్కడ చెప్పవద్దు లేదా టైప్ చేయవద్దు.', signature: 'ఈ గడిలో సంతకం చేయండి. మీ పేరును రాయకుండా సంతకం పెట్టండి.', noLocation: 'ఈ గడిని గుర్తించాం, కానీ పేపర్‌పై ఖచ్చితమైన స్థానం చూపలేకపోయాం.', progress: 'గడి', of: 'లో', microphone: 'సమాధానం చెప్పండి', convert: 'సమాధానాన్ని మార్చండి', converting: 'మారుస్తోంది…', type: 'మాట్లాడలేకపోతే మీ సమాధానాన్ని టైప్ చేయండి.', review: 'సమాధానాలు చూడండి', completed: 'చివరి గడికి వచ్చారు. సిద్ధమైనప్పుడు సమాధానాలు పరిశీలించండి.', section: 'విభాగం' },
  hi: { title: 'आवाज़ से फ़ॉर्म भरने में मदद', helper: 'मैं एक बार में एक खाना समझाऊँगा। आगे कब जाना है, यह आप तय करें।', write: 'फ़ॉर्म में क्या लिखें', answer: 'आपका जवाब', target: 'फ़ॉर्म की भाषा', repeat: 'निर्देश फिर सुनें', simple: 'मुझे समझ नहीं आया', listenAnswer: 'जवाब सुनें', previous: 'पिछला खाना', next: 'अगला खाना', manual: 'इसे सीधे अपने कागज़ी फ़ॉर्म पर लिखें। यहाँ बोलें या टाइप न करें।', signature: 'इस जगह हस्ताक्षर करें। अपना नाम लिखने के बजाय हस्ताक्षर करें।', noLocation: 'खाना पहचान लिया गया, लेकिन उसकी सही जगह हाइलाइट नहीं हो सकी।', progress: 'खाना', of: 'में से', microphone: 'जवाब बोलें', convert: 'जवाब बदलें', converting: 'बदला जा रहा है…', type: 'बोलना उपलब्ध न हो तो जवाब टाइप करें।', review: 'जवाब देखें', completed: 'आप आख़िरी खाने पर हैं। तैयार होने पर जवाब जाँचें।', section: 'खंड' },
  ta: { title: 'குரல் வழி படிவ உதவி', helper: 'ஒவ்வொரு பெட்டியையும் விளக்குகிறேன். அடுத்ததாக எப்போது செல்ல வேண்டும் என்பதை நீங்களே முடிவு செய்யுங்கள்.', write: 'படிவத்தில் என்ன எழுத வேண்டும்', answer: 'உங்கள் பதில்', target: 'படிவத்தின் மொழி', repeat: 'வழிமுறையை மீண்டும் கேளுங்கள்', simple: 'எனக்குப் புரியவில்லை', listenAnswer: 'பதிலைக் கேளுங்கள்', previous: 'முந்தைய பெட்டி', next: 'அடுத்த பெட்டி', manual: 'இதை உங்கள் காகிதப் படிவத்தில் நேரடியாக எழுதுங்கள். இங்கே சொல்லவோ தட்டச்சு செய்யவோ வேண்டாம்.', signature: 'இந்த இடத்தில் கையொப்பமிடுங்கள். பெயரை எழுதாமல் கையொப்பமிடுங்கள்.', noLocation: 'இந்தப் புலம் கண்டறியப்பட்டது; அதன் இடத்தைத் துல்லியமாகக் காட்ட முடியவில்லை.', progress: 'பெட்டி', of: 'இல்', microphone: 'பதிலைச் சொல்லுங்கள்', convert: 'பதிலை மாற்றுங்கள்', converting: 'மாற்றப்படுகிறது…', type: 'பேச முடியாவிட்டால் பதிலைத் தட்டச்சு செய்யுங்கள்.', review: 'பதில்களைப் பாருங்கள்', completed: 'கடைசி பெட்டிக்கு வந்துவிட்டீர்கள். தயாரானதும் பதில்களைச் சரிபார்க்கவும்.', section: 'பிரிவு' },
  kn: { title: 'ಧ್ವನಿ ಮೂಲಕ ಫಾರ್ಮ್ ತುಂಬುವ ಸಹಾಯ', helper: 'ಒಂದೊಂದೇ ಖಾಲಿ ಜಾಗವನ್ನು ವಿವರಿಸುತ್ತೇನೆ. ಮುಂದುವರಿಯುವ ಸಮಯವನ್ನು ನೀವೇ ಆರಿಸಿ.', write: 'ಫಾರ್ಮ್‌ನಲ್ಲಿ ಏನು ಬರೆಯಬೇಕು', answer: 'ನಿಮ್ಮ ಉತ್ತರ', target: 'ಫಾರ್ಮ್ ಬರೆಯುವ ಭಾಷೆ', repeat: 'ಸೂಚನೆಯನ್ನು ಮತ್ತೆ ಕೇಳಿ', simple: 'ನನಗೆ ಅರ್ಥವಾಗಲಿಲ್ಲ', listenAnswer: 'ಉತ್ತರ ಕೇಳಿ', previous: 'ಹಿಂದಿನ ಜಾಗ', next: 'ಮುಂದಿನ ಜಾಗ', manual: 'ಇದನ್ನು ನಿಮ್ಮ ಕಾಗದದ ಫಾರ್ಮ್‌ನಲ್ಲಿ ನೇರವಾಗಿ ಬರೆಯಿರಿ. ಇಲ್ಲಿ ಹೇಳಬೇಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಬೇಡಿ.', signature: 'ಈ ಜಾಗದಲ್ಲಿ ಸಹಿ ಮಾಡಿ. ನಿಮ್ಮ ಹೆಸರನ್ನು ಬರೆಯದೆ ಸಹಿ ಮಾಡಿ.', noLocation: 'ಈ ಜಾಗವನ್ನು ಗುರುತಿಸಲಾಗಿದೆ, ಆದರೆ ಅದರ ನಿಖರ ಸ್ಥಾನವನ್ನು ತೋರಿಸಲಾಗಲಿಲ್ಲ.', progress: 'ಜಾಗ', of: 'ರಲ್ಲಿ', microphone: 'ಉತ್ತರ ಹೇಳಿ', convert: 'ಉತ್ತರ ಬದಲಿಸಿ', converting: 'ಬದಲಿಸಲಾಗುತ್ತಿದೆ…', type: 'ಮಾತನಾಡಲು ಸಾಧ್ಯವಿಲ್ಲದಿದ್ದರೆ ಉತ್ತರ ಟೈಪ್ ಮಾಡಿ.', review: 'ಉತ್ತರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ', completed: 'ಕೊನೆಯ ಜಾಗಕ್ಕೆ ಬಂದಿದ್ದೀರಿ. ಸಿದ್ಧವಾದಾಗ ಉತ್ತರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.', section: 'ವಿಭಾಗ' },
  ml: { title: 'ശബ്ദത്തിലൂടെ ഫോം പൂരിപ്പിക്കാൻ സഹായം', helper: 'ഓരോ ബോക്സും ഓരോന്നായി വിശദീകരിക്കാം. അടുത്തതിലേക്ക് പോകുന്നത് നിങ്ങൾ തീരുമാനിക്കുക.', write: 'ഫോമിൽ എന്ത് എഴുതണം', answer: 'നിങ്ങളുടെ ഉത്തരം', target: 'ഫോമിന്റെ എഴുത്തുഭാഷ', repeat: 'നിർദേശം വീണ്ടും കേൾക്കുക', simple: 'എനിക്ക് മനസ്സിലായില്ല', listenAnswer: 'ഉത്തരം കേൾക്കുക', previous: 'മുമ്പത്തെ ഭാഗം', next: 'അടുത്ത ഭാഗം', manual: 'ഇത് പേപ്പർ ഫോമിൽ നേരിട്ട് എഴുതുക. ഇവിടെ പറയുകയോ ടൈപ്പ് ചെയ്യുകയോ വേണ്ട.', signature: 'ഈ സ്ഥലത്ത് ഒപ്പിടുക. പേര് എഴുതാതെ ഒപ്പിടുക.', noLocation: 'ഈ ഫീൽഡ് കണ്ടെത്തി, പക്ഷേ കൃത്യമായ സ്ഥാനം ഹൈലൈറ്റ് ചെയ്യാനായില്ല.', progress: 'ഫീൽഡ്', of: 'ൽ', microphone: 'ഉത്തരം പറയുക', convert: 'ഉത്തരം മാറ്റുക', converting: 'മാറ്റുന്നു…', type: 'സംസാരിക്കാൻ കഴിയില്ലെങ്കിൽ ഉത്തരം ടൈപ്പ് ചെയ്യുക.', review: 'ഉത്തരങ്ങൾ പരിശോധിക്കുക', completed: 'അവസാന ഫീൽഡിലെത്തി. തയ്യാറാകുമ്പോൾ ഉത്തരങ്ങൾ പരിശോധിക്കുക.', section: 'വിഭാഗം' },
}

function PaperPreview({ file, field, label, onUpload }: { file: File | null; field?: FormField; label: string; onUpload: (file: File) => void }) {
  const [url, setUrl] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => { if (!file) { setUrl(''); return }; const value = URL.createObjectURL(file); setUrl(value); return () => URL.revokeObjectURL(value) }, [file])
  if (!file || !url) return <div className="guided-paper-empty"><FileText size={25}/><b>No form uploaded yet</b><span>Choose a clear photo or PDF to see your form here.</span><input ref={inputRef} hidden type="file" accept="application/pdf,image/jpeg,image/png,image/webp,.pdf,.jpg,.jpeg,.png,.webp" onChange={event => { const chosen = event.target.files?.[0]; if (chosen) onUpload(chosen); event.target.value = '' }}/><button className="primary-button" onClick={() => inputRef.current?.click()}>Upload a form</button></div>
  const location = field?.location
  return <div className="guided-paper-frame">
    {file.type === 'application/pdf' ? <iframe title="Uploaded form preview" src={`${url}#toolbar=0&navpanes=0&page=1`} /> : <img src={url} alt="Uploaded paper form" />}
    {location && <div className="guided-paper-highlight" aria-label={label} style={{ left: `${location.x * 100}%`, top: `${location.y * 100}%`, width: `${location.width * 100}%`, height: `${location.height * 100}%` }} />}
  </div>
}

export default function VoiceGuidedForm({ values, onChange, onVoiceStart, onCancel, onRead, schema, command, language, file, onUploadFile, loading, error, onRetry, onExplainSimple, onTranslateAnswer, pendingVoiceAnswer, onConfirmVoiceAnswer, onCancelVoiceAnswer, onRepeatVoiceAnswer }: {
  values: Record<string, string>; onChange: (id: string, value: string) => void; onVoiceStart: (id: string) => void
  onCancel: () => void; onRead: (text: string) => void; schema: FormSchema | null; command?: { name: string; id: number } | null
  language: Language; file: File | null; onUploadFile: (file: File) => void; loading: boolean; error: string; onExplainSimple: (field: FormField) => void; onTranslateAnswer: (answer: string, target: LanguageName, field: FormField) => Promise<string>
  onRetry: () => void
  pendingVoiceAnswer: { fieldId: string; text: string } | null
  onConfirmVoiceAnswer: () => void
  onCancelVoiceAnswer: () => void
  onRepeatVoiceAnswer: () => void
}) {
  const fields = schema?.fields || []
  const uploadInputRef = useRef<HTMLInputElement>(null)
  const [step, setStep] = useState(0)
  const [writeLanguage, setWriteLanguage] = useState<LanguageName>(() => {
    const detected = schema?.fields.find(field => languageNames.includes(field.writingLanguage as LanguageName))?.writingLanguage as LanguageName | undefined
    return detected || schema?.language || languageConfig[language].backendName
  })
  const [busy, setBusy] = useState(false)
  const [conversionError, setConversionError] = useState('')
  const [review, setReview] = useState(false)
  const current = fields[Math.min(step, fields.length - 1)] || ({ id: '', label: '', type: 'text', required: false } satisfies FormField)
  const words = copy[language]
  const entered = useMemo(() => fields.filter(field => field.type === 'manual' || field.type === 'signature' || Boolean(values[field.id]?.trim())).length, [fields, values])
  const instruction = current.type === 'manual' ? words.manual : current.type === 'signature' ? words.signature : current.explanation || `Write ${current.label} here.`
  const fillingSteps = [
    'Look at the highlighted box on your form.',
    'Read or listen to the instruction for that box.',
    'Say your answer or type it, then check what to write.',
    'Write it on your paper form and continue to the next box.',
    'Review your answers when you reach the end.',
  ]
  const readFillingSteps = () => onRead(`How to fill this form. ${fillingSteps.map((item, index) => `Step ${index + 1}. ${item}`).join(' ')}`)

  useEffect(() => { if (current?.writingLanguage && languageNames.includes(current.writingLanguage as LanguageName)) setWriteLanguage(current.writingLanguage as LanguageName) }, [schema, current?.id])
  useEffect(() => { if (fields.length) onRead(instruction) }, [step, schema, language])
  useEffect(() => { if (!command || !current) return
    if (command.name === 'next') next()
    else if (command.name === 'go back') setStep(value => Math.max(0, value - 1))
    else if (command.name === 'repeat instructions') onRead(current.explanation || `${current.label}.`)
    else if (command.name === 'explain this') onExplainSimple(current)
    else if (command.name === 'change answer') document.getElementById(`guided-answer-${current.id}`)?.focus()
  // Keep command execution tied to the user's explicit command ID.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [command?.id])

  const next = () => { if (step >= fields.length - 1) setReview(true); else setStep(value => value + 1) }
  const previous = () => { if (review) setReview(false); else setStep(value => Math.max(0, value - 1)) }
  const convertAnswer = async () => {
    const answer = values[current.id]?.trim()
    if (!answer) return
    setBusy(true)
    setConversionError('')
    try { onChange(current.id, await onTranslateAnswer(answer, writeLanguage, current)) }
    catch { setConversionError('Could not convert this answer. Your original answer is still available to edit.') }
    finally { setBusy(false) }
  }
  const answer = current ? values[current.id] || '' : ''
  if (!fields.length) return <section className="workflow-panel guided-form"><h2>{words.title}</h2><p>{words.helper}</p><div className="guided-form-wait">{loading ? <><span className="form-progress busy"/><p>{file ? 'Reading the labels on your uploaded form…' : 'Preparing your form guide…'}</p></> : error ? <><p className="form-validation" role="alert">{error}</p><button className="secondary-button" onClick={onRetry}>Retry</button></> : <><FileText size={25}/><b>Upload a form photo or PDF to get started.</b></>}<input ref={uploadInputRef} hidden type="file" accept="application/pdf,image/jpeg,image/png,image/webp,.pdf,.jpg,.jpeg,.png,.webp" onChange={event => { const chosen = event.target.files?.[0]; if (chosen) onUploadFile(chosen); event.target.value = '' }}/><button className="primary-button" onClick={() => uploadInputRef.current?.click()}>{file ? 'Upload another form' : 'Upload a form'}</button></div></section>
  if (review) return <section className="workflow-panel guided-form"><div className="guided-form-title"><span className="guided-form-icon"><Check size={20}/></span><div><h2>{words.review}</h2><p>{words.completed}</p></div></div><dl className="form-review">{fields.map(field => <div key={field.id}><dt>{field.label}{field.section ? ` · ${field.section}` : ''}</dt><dd>{field.type === 'manual' ? words.manual : field.type === 'signature' ? words.signature : values[field.id] || '—'}</dd><button className="text-button" onClick={() => { setStep(fields.indexOf(field)); setReview(false) }}>Edit</button></div>)}</dl><div className="guided-actions"><button className="secondary-button" onClick={previous}><ArrowLeft size={16}/>{words.previous}</button><button className="secondary-button" onClick={onCancel}>Close</button></div></section>

  return <section className="workflow-panel guided-form" aria-labelledby="guided-form-title">
    <header className="guided-form-title"><span className="guided-form-icon"><FileText size={20}/></span><div><h2 id="guided-form-title">{schema?.formTitle || words.title}</h2><p>{words.helper}</p></div></header>
    {error&&<div className="guided-form-wait"><p className="form-validation" role="alert">{error}</p><button className="secondary-button" onClick={onRetry}>Retry</button></div>}
    <details className="guided-steps">
      <summary>How to fill this form</summary>
      <ol>{fillingSteps.map((item, index) => <li key={item}><span>Step {index + 1}</span>{item}</li>)}</ol>
      <button className="guided-tool-button" onClick={readFillingSteps}><Volume2 size={16}/>Listen to all steps</button>
    </details>
    <div className="guided-progress-row"><span>{words.progress} {step + 1} {words.of} {fields.length}</span><span>{entered} / {fields.length} {words.review}</span></div>
    <div className="form-progress" role="progressbar" aria-label={`${words.progress} ${step + 1} ${words.of} ${fields.length}`} aria-valuemin={1} aria-valuemax={fields.length} aria-valuenow={step + 1}><span style={{ width: `${(step + 1) / fields.length * 100}%` }} /></div>
    <div className="guided-form-grid">
      <div className="guided-preview-column"><div className="guided-subheading"><b>Original form</b><span>{file?.name || ''}</span></div><PaperPreview file={file} field={current} label={current.label} onUpload={onUploadFile}/>{file && (current.location ? <p className="guided-highlight-hint"><span/>Current field highlighted on the page</p> : <p className="guided-preview-hint">{words.noLocation}</p>)}</div>
      <div className="guided-field-column">
        {current.section && <span className="guided-section-label">{words.section}: {current.section}</span>}
        <span className="guided-field-count">{words.progress} {step + 1} {words.of} {fields.length}</span>
        <h3 className="guided-field-label">{current.label}{current.required ? ' *' : ''}</h3>
        <div className="guided-instruction"><span className="guided-instruction-language"><Globe2 size={15}/>{languageConfig[language].label}</span><p>{instruction}</p><button className="guided-tool-button" onClick={() => onRead(instruction)}><Volume2 size={16}/>{words.repeat}</button><button className="guided-tool-button" onClick={() => onExplainSimple(current)}>{words.simple}</button></div>
        {current.type === 'manual' ? <div className="guided-manual-callout">{words.manual}</div> : current.type === 'signature' ? <div className="guided-manual-callout">{words.signature}</div> : current.type === 'attachment' ? <><label className="guided-answer-label" htmlFor={`guided-answer-${current.id}`}>{words.answer}</label><input id={`guided-answer-${current.id}`} type="file" onChange={event => onChange(current.id, event.target.files?.[0]?.name || '')}/>{answer && <div className="guided-answer-display"><span>{words.write}</span><strong>{answer}</strong></div>}</> : <>
          {current.type === 'checkbox' || current.type === 'radio' ? <div className="schema-options">{(current.options || []).map(option => <label key={option}><input type={current.type} name={current.id} checked={current.type === 'radio' ? answer === option : answer.split('|').includes(option)} onChange={event => onChange(current.id, current.type === 'radio' ? option : event.target.checked ? [...new Set([...answer.split('|').filter(Boolean), option])].join('|') : answer.split('|').filter(item => item && item !== option).join('|'))}/>{option}</label>)}</div> : current.type === 'select' ? <select id={`guided-answer-${current.id}`} value={answer} onChange={event => onChange(current.id, event.target.value)}><option value="">Choose an option</option>{(current.options || []).map(option => <option key={option}>{option}</option>)}</select> : <>
            <label className="guided-answer-label" htmlFor={`guided-answer-${current.id}`}>{words.answer}</label>
            <textarea id={`guided-answer-${current.id}`} className="guided-answer-input" rows={current.type === 'address' || current.type === 'textarea' ? 4 : 2} value={answer} onChange={event => onChange(current.id, event.target.value)} placeholder={words.type}/>
            <div className="guided-writing-language"><label htmlFor="writing-language">{words.target}</label><select id="writing-language" value={writeLanguage} onChange={event => setWriteLanguage(event.target.value as LanguageName)}>{languageNames.map(name => <option key={name} value={name}>{name}</option>)}</select></div>
            <div className="guided-answer-display" aria-live="polite"><span>{answer ? words.write : 'Example — not your answer'}</span><strong>{answer || current.example || '…'}</strong></div>
            {pendingVoiceAnswer?.fieldId === current.id && <div className="voice-answer-confirm" role="group" aria-label="Confirm recognized answer"><b>Did you mean:</b><span>{pendingVoiceAnswer.text}</span><small>This is not saved until you confirm.</small><div><button className="primary-button" onClick={onConfirmVoiceAnswer}>Yes, use this answer</button><button className="secondary-button" onClick={onCancelVoiceAnswer}>No, I will type or edit</button><button className="secondary-button" onClick={onRepeatVoiceAnswer}>Speak again</button></div></div>}
            <div className="guided-field-tools"><button className="primary-button" onClick={() => onVoiceStart(current.id)}><Mic size={17}/>{words.microphone}</button><button className="secondary-button" onClick={() => onRead(answer)} disabled={!answer.trim()}><Volume2 size={16}/>{words.listenAnswer}</button><button className="secondary-button" onClick={() => void convertAnswer()} disabled={!answer.trim() || busy}><RotateCcw size={16}/>{busy ? words.converting : `${words.convert} → ${writeLanguage}`}</button></div>{conversionError && <p className="form-validation" role="alert">{conversionError}</p>}
          </>}
        </>}
        {current.type === 'manual' && <div className="guided-answer-display"><span>{words.write}</span><strong>{words.manual}</strong></div>}
      </div>
    </div>
    <footer className="guided-actions">{step > 0 && <button className="secondary-button" onClick={previous}><ArrowLeft size={16}/>{words.previous}</button>} {!current.required && <button className="secondary-button" onClick={next}>Skip optional</button>}<span className="guided-manual-ready">{current.type === 'manual' || current.type === 'signature' ? 'When you have written this on your paper, continue when ready.' : 'Your answer will not be written onto or submitted from this file.'}</span><button className="primary-button" onClick={next}>{step === fields.length - 1 ? words.review : words.next}<ArrowRight size={16}/></button></footer>
  </section>
}
