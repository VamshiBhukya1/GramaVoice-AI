import { Copy, Download, FileText, RefreshCw, Volume2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Language } from '../types'
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis'

export default function ComplaintPreview({ complaint, title = 'Public service complaint', language = 'en', onRegenerate }: { complaint?: string; title?: string; language?: Language; onRegenerate?:(language:Language)=>void }) {
  const speech = useSpeechSynthesis(language)
  const [content, setContent] = useState(complaint ?? '')
  const [status, setStatus] = useState('')
  const [targetLanguage, setTargetLanguage] = useState(language)
  useEffect(() => setContent(complaint ?? ''), [complaint])
  useEffect(() => setTargetLanguage(language), [language])
  if (!complaint) return <div className="connection-note"><FileText size={14}/><span>Complaint preview will appear here once the assistant service is connected.</span></div>
  const copy = async () => {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(content)
      else throw new Error('Clipboard unavailable')
      setStatus('Complaint copied to clipboard.')
    } catch {
      const field = document.createElement('textarea'); field.value = content; field.setAttribute('readonly', ''); field.style.position = 'fixed'; field.style.opacity = '0'
      document.body.append(field); field.select()
      const copied = document.execCommand('copy'); field.remove()
      setStatus(copied ? 'Complaint copied to clipboard.' : 'Copy was blocked. Select the text above and copy it manually.')
    }
  }
  const download = () => {
    const slug = title.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'public-service-complaint'
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a'); link.href = url; link.download = `${slug}.txt`; link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setStatus('Complaint downloaded as a text file.')
  }
  return <section className="complaint-preview" aria-label="Editable complaint draft"><div className="complaint-preview-heading"><FileText size={18}/><h3>{title}</h3><span>Editable draft</span></div><label className="sr-only" htmlFor="complaint-content">Complaint text</label><textarea id="complaint-content" value={content} onChange={event=>{setContent(event.target.value);setStatus('')}} rows={12}/><div className="document-tools"><button onClick={copy}><Copy size={15}/> Copy</button><button onClick={download}><Download size={15}/> Download .txt</button><button onClick={()=>window.print()}><Download size={15}/> Print / save PDF</button><button onClick={()=>speech.speak(content)}><Volume2 size={15}/> Listen / replay</button><button onClick={speech.pause}>Pause</button><button onClick={speech.resume}>Resume</button><button onClick={speech.stop}>Stop</button>{onRegenerate&&<><label htmlFor="draft-language">Draft language</label><select id="draft-language" value={targetLanguage} onChange={event=>setTargetLanguage(event.target.value as Language)}><option value="en">English</option><option value="te">తెలుగు</option></select><button onClick={()=>onRegenerate(targetLanguage)}><RefreshCw size={15}/> Regenerate</button></>}</div>{(status||speech.notice)&&<p className="document-status" role="status" aria-live="polite">{status||speech.notice}</p>}</section>
}
