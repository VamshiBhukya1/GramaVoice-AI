import { useEffect, useRef, useState } from 'react'
import { Camera, FileText, ImagePlus, RotateCcw, Trash2, Volume2 } from 'lucide-react'
import type { AssistantResult, Language } from '../types'
import { prepareDocumentFile } from '../utils/documentFiles'

type DocumentAction = 'explain' | 'extract' | 'summarize' | 'translate' | 'identify_fields'

export default function DocumentExplanationPanel({ text, onTextChange, result, language, onAnalyze, onRead, onAsk, loading, error, file, onFileChange, onAnalyzeFile, fileLoading, fileError, onGenerateComplaint, onUseDetectedFields }: {
  text: string; onTextChange: (value: string) => void; result: AssistantResult | null; language: Language
  onAnalyze: () => void; onRead: (text: string) => void; onAsk: (question: string) => void; loading: boolean; error: string
  file: File | null; onFileChange: (file: File | null) => void; onAnalyzeFile: (action: DocumentAction) => void; fileLoading: boolean; fileError: string
  onGenerateComplaint: () => void; onUseDetectedFields: () => void
}) {
  const te = language === 'te'
  const imageInput = useRef<HTMLInputElement>(null)
  const pdfInput = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [fileAction, setFileAction] = useState<DocumentAction>('explain')
  const [previewUrl, setPreviewUrl] = useState('')

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(track => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setCameraOpen(false)
  }
  useEffect(() => () => { streamRef.current?.getTracks().forEach(track => track.stop()) }, [])
  useEffect(() => {
    if (!cameraOpen || !streamRef.current || !videoRef.current) return
    videoRef.current.srcObject = streamRef.current
    void videoRef.current.play().catch(() => setCameraError('The camera preview could not start. You can upload an image instead.'))
  }, [cameraOpen])
  useEffect(() => {
    if (!file) { setPreviewUrl(''); return }
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const chooseFile = async (candidate?: File) => {
    if (!candidate) return
    try { onFileChange(await prepareDocumentFile(candidate)); setCameraError('') }
    catch (cause) { setCameraError(cause instanceof Error ? cause.message : 'The selected file is not supported.') }
  }
  const chooseSampleImage = async () => {
    try {
      const response = await fetch('/samples/cash-withdrawal-slip.webp')
      if (!response.ok) throw new Error('The sample image could not be loaded.')
      const image = await response.blob()
      await chooseFile(new File([image], 'cash-withdrawal-slip.webp', { type: image.type || 'image/webp' }))
    } catch (cause) {
      setCameraError(cause instanceof Error ? cause.message : 'The sample image could not be loaded.')
    }
  }
  const openCamera = async () => {
    setCameraError('')
    if (!navigator.mediaDevices?.getUserMedia) { setCameraError('Camera access is unavailable here. Use Upload Image or type the document text.'); return }
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      setCameraOpen(true)
    } catch (cause) {
      const errorName = (cause as DOMException)?.name
      setCameraError(errorName === 'NotAllowedError' || errorName === 'SecurityError' ? 'Camera permission was denied. You can upload an image or paste the text instead.' : 'No camera is available. You can upload an image or paste the text instead.')
      stopCamera()
    }
  }
  const capture = () => {
    const video = videoRef.current
    if (!video?.videoWidth || !video.videoHeight) { setCameraError('The camera is not ready yet. Please wait and try again.'); return }
    const scale = Math.min(1, 1800 / Math.max(video.videoWidth, video.videoHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(video.videoWidth * scale); canvas.height = Math.round(video.videoHeight * scale)
    const context = canvas.getContext('2d')
    if (!context) { setCameraError('The camera image could not be captured. Try Upload Image instead.'); return }
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob(blob => {
      if (!blob) { setCameraError('The camera image could not be captured. Try Upload Image instead.'); return }
      void chooseFile(new File([blob], `gramavoice-photo-${Date.now()}.jpg`, { type: 'image/jpeg' }))
      stopCamera()
    }, 'image/jpeg', 0.84)
  }

  const submitText = () => { if (text.trim()) onAnalyze() }
  const speechText = result ? [result.summary, result.extractedText, ...(result.importantInformation ?? []), ...(result.difficultTerms ?? []).map(item => `${item.term}: ${item.explanation}`), ...(result.datesAndDeadlines ?? []), ...(result.actionsRequired ?? []), ...(result.requiredDocuments ?? []), result.limitation].filter(Boolean).join('. ') : ''
  const isPdf = file?.type === 'application/pdf'
  return <section className="workflow-panel document-panel" aria-labelledby="document-panel-title">
    <div className="workflow-kicker">{te ? 'పత్రం వివరణ' : 'DOCUMENT ASSISTANT'}</div>
    <h2 id="document-panel-title">{te ? 'పత్రం లేదా చిత్రాన్ని అర్థం చేసుకోండి' : 'Understand a document or image'}</h2>
    <p>{te ? 'ఫోటో తీయండి, చిత్రం లేదా PDF ఎంచుకోండి, లేదా పాఠ్యాన్ని అతికించండి.' : 'Take a photo, choose an image or PDF, or paste text. The file is sent only after you press Analyze.'}</p>

    <button className="sample-document-card" onClick={() => void chooseSampleImage()}>
      <img src="/samples/cash-withdrawal-slip.webp" alt="Sample bank cash withdrawal slip"/>
      <span><b>{te ? 'నమూనా చిత్రాన్ని ఉపయోగించండి' : 'Try the sample image'}</b><small>{te ? 'డెమో మోడ్ నమూనా సమాధానం చూపిస్తుంది; లైవ్ AI చిత్రాన్ని విశ్లేషిస్తుంది.' : 'Demo Mode shows a sample response; Live AI analyzes this image. Upload another image below.'}</small></span>
    </button>
    <div className="document-upload-actions">
      <button className="secondary-button" onClick={()=>void openCamera()}><Camera size={16}/>{te?'ఫోటో తీయండి':'Take Photo'}</button>
      <button className="secondary-button" onClick={()=>imageInput.current?.click()}><ImagePlus size={16}/>{te?'చిత్రం ఎంచుకోండి':'Upload Image'}</button>
      <button className="secondary-button" onClick={()=>pdfInput.current?.click()}><FileText size={16}/>{te?'PDF ఎంచుకోండి':'Upload PDF'}</button>
      <input ref={imageInput} hidden type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" onChange={event=>{void chooseFile(event.target.files?.[0]);event.target.value=''}} aria-label="Choose JPG, PNG, or WEBP image"/>
      <input ref={pdfInput} hidden type="file" accept="application/pdf,.pdf" onChange={event=>{void chooseFile(event.target.files?.[0]);event.target.value=''}} aria-label="Choose PDF document"/>
    </div>
    {cameraOpen&&<div className="camera-capture" aria-label="Camera preview"><video ref={videoRef} autoPlay playsInline muted aria-label="Live camera preview"/><div className="document-upload-actions"><button className="primary-button" onClick={capture}><Camera size={16}/>{te?'ఫోటో తీయండి':'Capture photo'}</button><button className="secondary-button" onClick={stopCamera}><RotateCcw size={16}/>{te?'రద్దు':'Cancel'}</button></div></div>}
    {cameraError&&<p className="form-validation" role="alert">{cameraError}</p>}
    {file&&<div className="selected-document"><div className="selected-document-heading"><b>{file.name}</b><span>{(file.size/1024/1024).toFixed(1)} MB</span><button className="text-button" onClick={()=>onFileChange(null)} aria-label="Remove selected document"><Trash2 size={15}/> Remove</button></div>{previewUrl&&(isPdf?<iframe src={previewUrl} title={`PDF preview: ${file.name}`} className="pdf-preview"/>:<img src={previewUrl} alt={`Preview of ${file.name}`} className="image-preview"/>)}<div className="document-upload-actions"><label htmlFor="document-action">{te?'చర్య':'What should I do?'}</label><select id="document-action" value={fileAction} onChange={event=>setFileAction(event.target.value as DocumentAction)}><option value="explain">Explain</option><option value="extract">Extract text</option><option value="summarize">Summarize</option><option value="translate">Translate to selected language</option><option value="identify_fields">Identify form fields</option></select><button className="primary-button" onClick={()=>onAnalyzeFile(fileAction)} disabled={fileLoading}>{fileLoading?'Analyzing…':'Analyze document'}</button><button className="secondary-button" onClick={()=>onAnalyzeFile('identify_fields')} disabled={fileLoading}>{fileLoading?'Reading fields…':'Fill this blank form'}</button></div><p className="privacy-hint">Choose Analyze or Fill this blank form. The document is processed in memory for this request and is not permanently stored by GramaVoice.</p></div>}

    <div className="document-text-input"><label htmlFor="document-text">{te?'અથવા పత్రం పాఠ్యాన్ని అతికించండి':'Or paste document text'} <span>{text.length}/8,000</span></label><textarea id="document-text" value={text} onChange={event=>onTextChange(event.target.value)} rows={6} maxLength={8000} placeholder={te?'పత్రం నుంచి పాఠ్యాన్ని ఇక్కడ అతికించండి…':'Paste text from a letter or notice…'}/><div className="document-submit-row"><button className="primary-button" onClick={submitText} disabled={loading||!text.trim()}><FileText size={16}/>{loading?(te?'వివరిస్తోంది…':'Explaining…'):(te?'పాఠ్యాన్ని వివరించండి':'Explain pasted text')}</button><span>Remove personal details you do not want sent to AI processing.</span></div></div>
    {error&&<p className="form-validation" role="alert">{error}</p>}
    {fileError&&<p className="form-validation" role="alert">{fileError} {file&&<button className="text-button" onClick={()=>onAnalyzeFile(fileAction)}>Retry</button>}</p>}
    {result&&<div className="document-results"><div className="workflow-panel-heading"><h3>{te?'సులభమైన సారాంశం':'Simple summary'}</h3><button className="listen-button" onClick={()=>onRead(speechText)}><Volume2 size={15}/>{te?'వినండి':'Listen'}</button></div><p>{result.summary}</p>{result.safetyNotice&&<p className="verification-notice">{result.safetyNotice}</p>}{(result.documentType||result.purpose)&&<div className="document-classification"><b>{result.documentType || 'Document type unclear'}</b><span>{result.documentClassification?.replace('_',' ') || 'Document'}</span>{result.purpose&&<p>{result.purpose}</p>}</div>}{(result.requiredInformation?.length??0)>0&&<ResultList title="Information requested by this document" items={result.requiredInformation!}/ >}{(result.missingInformation?.length??0)>0&&<ResultList title="Blank or missing details" items={result.missingInformation!}/ >}
      {result.extractedText&&<details className="extracted-text"><summary>{te?'చదివిన పాఠ్యం చూడండి':'View extracted source text'}</summary><pre>{result.extractedText}</pre></details>}
      {(result.importantInformation?.length??0)>0&&<ResultList title={te?'ముఖ్యమైన సమాచారం':'Important information'} items={result.importantInformation!}/ >}
      {(result.difficultTerms?.length??0)>0&&<><h3>{te?'క్లిష్టమైన పదాలు':'Difficult terms'}</h3><dl className="term-list">{result.difficultTerms!.map(item=><div key={item.term}><dt>{item.term}</dt><dd>{item.explanation}</dd></div>)}</dl></>}
      {(result.datesAndDeadlines?.length??0)>0&&<ResultList title={te?'పత్రంలో ఉన్న తేదీలు':'Dates and deadlines stated in the source'} items={result.datesAndDeadlines!}/ >}
      {(result.actionsRequired?.length??0)>0&&<ResultList title={te?'పత్రం చెప్పిన చర్యలు':'Actions stated in the source'} items={result.actionsRequired!}/ >}
      {(result.requiredDocuments?.length??0)>0&&<ResultList title="Required documents stated in the source" items={result.requiredDocuments!}/>}
      {result.detectedFields?.length ? <><h3>{te?'గుర్తించిన ఫారమ్ ప్రశ్నలు':'Form fields found'}</h3><ul className="guidance-list">{result.detectedFields.map(field=><li key={field.id}>{field.label}{field.required?' *':''} — {field.explanation}</li>)}</ul><button className="secondary-button" onClick={onUseDetectedFields}>Use these fields in Form Assistance</button></>:null}
      {file&&<div className="document-next-actions"><b>What would you like me to do with this document?</b><div><button onClick={()=>onAnalyzeFile('explain')}>Explain it</button><button onClick={onUseDetectedFields} disabled={!result.detectedFields?.length}>Help fill it</button><button onClick={()=>onAnalyzeFile('translate')}>Translate it</button><button onClick={()=>onAnalyzeFile('summarize')}>Summarize it</button><button onClick={()=>onRead(speechText)}>Read it aloud</button></div></div>}
      {result.documentContext&&<button className="secondary-button" onClick={onGenerateComplaint}>Prepare a complaint from this document</button>}
      {(result.questionsToAsk?.length??0)>0&&<div className="suggested-questions"><b>{te?'మీరు అడగవచ్చు':'Questions you can ask'}</b>{result.questionsToAsk!.map(question=><button key={question} onClick={()=>onAsk(question)}>{question}</button>)}</div>}
      <div className="verification-notice"><b>{te?'గమనిక':'Source and interpretation'}</b><p>{result.limitation || 'Dates and actions shown above come from supplied text when legible. The explanation is AI-generated, may be incomplete, and is not legal advice.'}</p></div>
    </div>}
  </section>
}

function ResultList({title,items}:{title:string;items:string[]}){return <><h3>{title}</h3><ul className="guidance-list">{items.map((item,index)=><li key={`${title}-${index}`}>{item}</li>)}</ul></>}
