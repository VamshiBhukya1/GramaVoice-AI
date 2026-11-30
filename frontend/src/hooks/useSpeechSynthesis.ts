import { useCallback, useEffect, useRef, useState } from 'react'
import type { Language } from '../types'
import { languageConfig } from '../utils/languages'

export function useSpeechSynthesis(language: Language) {
  const [state, setState] = useState<'idle' | 'speaking' | 'paused'>('idle')
  const [notice, setNotice] = useState('')
  const lastText = useRef('')
  const rate = useRef(0.9)
  const cancel = useCallback(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    setState('idle')
  }, [])

  const speak = useCallback((text: string): boolean => {
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      setNotice('Read aloud is not supported in this browser. The text is still available to read.'); return false
    }
    const config = languageConfig[language]
    const synth = window.speechSynthesis
    synth.cancel(); setNotice('')
    const voices = synth.getVoices()
    const voice = config.voiceHints.map(hint => voices.find(item => item.lang.toLowerCase() === hint.toLowerCase()))
      .find((item): item is SpeechSynthesisVoice => Boolean(item))
    if (!voice) {
      setState('idle')
      setNotice(`A ${config.label} voice is not available on this device. You can still read the message on screen.`)
      return false
    }
    lastText.current = text
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = config.code; utterance.voice = voice; utterance.rate = rate.current; utterance.pitch = 1
    utterance.onstart = () => setState('speaking')
    utterance.onend = () => setState('idle')
    utterance.onerror = () => { setState('idle'); setNotice('Audio playback stopped. The text is still available on screen.') }
    synth.speak(utterance)
    return true
  }, [language])
  const pause = useCallback(() => { if ('speechSynthesis' in window && state === 'speaking') { window.speechSynthesis.pause(); setState('paused') } }, [state])
  const resume = useCallback(() => { if ('speechSynthesis' in window && state === 'paused') { window.speechSynthesis.resume(); setState('speaking') } }, [state])
  const replay = useCallback((text?: string) => { const value = text || lastText.current; if (value) speak(value) }, [speak])
  const speakSlower = useCallback((text?: string) => {
    rate.current = Math.max(0.55, rate.current - 0.15)
    const value = text || lastText.current
    if (value) speak(value)
  }, [speak])
  useEffect(() => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); setState('idle') }, [language])
  useEffect(() => () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel() }, [])
  return { state, notice, speak, pause, resume, stop: cancel, replay, speakSlower }
}
