import { useCallback, useEffect, useRef, useState } from 'react'
import type { Language } from '../types'
import { languageConfig } from '../utils/languages'

type SpeechResult = { isFinal: boolean; 0?: { transcript: string } }
type RecognitionEvent = { resultIndex: number; results: ArrayLike<SpeechResult> }
type RecognitionError = { error: string }
type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number
  onstart: (() => void) | null; onresult: ((event: RecognitionEvent) => void) | null
  onerror: ((event: RecognitionError) => void) | null; onend: (() => void) | null
  start: () => void; stop: () => void; abort: () => void
}
declare global { interface Window { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition } }
export type VoiceState = 'idle' | 'requesting' | 'listening' | 'processing' | 'ready' | 'error' | 'denied' | 'unsupported'
const errorText: Record<string, string> = {
  'no-speech': "We couldn't recognize your speech. Please try again or type your message.",
  'audio-capture': 'No microphone was found. Connect a microphone or type your message.',
  'not-allowed': 'Microphone permission was denied. Allow microphone access in your browser, or type your message.',
  'service-not-allowed': 'Speech recognition is unavailable right now. Please try again or type your message.',
  network: 'Speech recognition needs a network connection in this browser. Please try again or type your message.',
  aborted: 'Voice input was stopped. You can try again or type your message.',
}

export function useSpeechRecognition(language: Language, onTranscript: (text: string) => void) {
  const [state, setState] = useState<VoiceState>('idle')
  const [interim, setInterim] = useState('')
  const [error, setError] = useState('')
  const active = useRef<Recognition | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const requestId = useRef(0)
  const gotFinal = useRef(false)
  const failed = useRef(false)
  const clearTimer = () => { if (timer.current !== undefined) window.clearTimeout(timer.current); timer.current = undefined }

  const stop = useCallback((cancel = false) => {
    requestId.current += 1
    clearTimer()
    const current = active.current
    active.current = null
    if (current) { current.onend = null; try { cancel ? current.abort() : current.stop() } catch { /* already stopped */ } }
    setInterim('')
    if (!cancel) setState(gotFinal.current ? 'ready' : 'idle')
  }, [])

  const start = useCallback(async () => {
    if (active.current) return
    const Constructor = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Constructor) { setError('Voice input is not supported in this browser. You can still type your message.'); setState('unsupported'); return }
    setError(''); setInterim(''); gotFinal.current = false; failed.current = false; setState('requesting')
    const thisRequest = ++requestId.current
    try {
      if (!navigator.mediaDevices?.getUserMedia) { setError('Microphone access is unavailable. You can still type your message.'); setState('unsupported'); return }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach(track => track.stop())
      if (thisRequest !== requestId.current) return
      // A permission prompt can resolve after the user has navigated or cancelled.
      const recognition = new Constructor()
      active.current = recognition
      recognition.lang = languageConfig[language].code
      recognition.continuous = false
      recognition.interimResults = true
      recognition.maxAlternatives = 3
      recognition.onstart = () => { setState('listening'); timer.current = window.setTimeout(() => {
        if (!gotFinal.current && active.current === recognition) { failed.current = true; setError('Listening timed out. Please try again or type your message.'); setState('error'); stop(true) }
      }, 15000) }
      recognition.onresult = event => {
        let finalText = ''; let interimText = ''
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const text = event.results[i]?.[0]?.transcript ?? ''
          if (event.results[i]?.isFinal) finalText += text
          else interimText += text
        }
        setInterim(interimText)
        if (finalText.trim()) { gotFinal.current = true; setState('processing'); onTranscript(finalText.trim()) }
      }
      recognition.onerror = event => {
        failed.current = true
        const message = errorText[event.error] ?? 'We could not recognize your speech. Please try again or type your message.'
        setError(message); setState(event.error === 'not-allowed' || event.error === 'service-not-allowed' ? 'denied' : 'error')
      }
      recognition.onend = () => {
        clearTimer(); active.current = null; setInterim('')
        if (!failed.current) setState(gotFinal.current ? 'ready' : 'error')
        if (!failed.current && !gotFinal.current) setError(errorText['no-speech'])
      }
      recognition.start()
    } catch (cause) {
      if (thisRequest !== requestId.current) return
      const current = active.current
      active.current = null
      if (current) { current.onend = null; try { current.abort() } catch { /* failed to start */ } }
      const err = cause as DOMException
      if (err.name === 'NotAllowedError' || err.name === 'SecurityError') { setError(errorText['not-allowed']); setState('denied') }
      else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') { setError(errorText['audio-capture']); setState('error') }
      else { setError('Microphone could not start. Check your browser permission, then try again or type your message.'); setState('error') }
    }
  }, [language, onTranscript, stop])

  const toggle = useCallback(() => { if (state === 'listening' || state === 'requesting') stop(); else void start() }, [state, start, stop])
  const reset = useCallback(() => { stop(true); setError(''); setState('idle') }, [stop])
  useEffect(() => { requestId.current += 1; if (active.current) { stop(true); setState('idle') } }, [language, stop])
  useEffect(() => () => { requestId.current += 1; clearTimer(); const current = active.current; active.current = null; if (current) { current.onend = null; try { current.abort() } catch { /* already stopped */ } } }, [])
  const statusText = ({ idle: 'Tap the microphone and speak.', requesting: 'Requesting microphone permission…', listening: 'Listening… Speak now.', processing: 'Converting your speech to text…', ready: 'Review your message before sending.', error, denied: error, unsupported: error } satisfies Record<VoiceState, string>)[state]
  return { state, listening: state === 'listening' || state === 'requesting', interim, error, statusText, start, stop: () => stop(), toggle, reset, clearError: () => setError('') }
}
