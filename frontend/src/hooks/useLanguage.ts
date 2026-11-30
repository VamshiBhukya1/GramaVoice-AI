import { useEffect, useState } from 'react'
import type { Language } from '../types'
export function useLanguage() {
  const [language, setLanguage] = useState<Language>(() => {
    try { const saved = window.localStorage.getItem('gramavoice-language'); return saved && ['en','te','hi','ta','kn','ml'].includes(saved) ? saved as Language : 'en' }
    catch { return 'en' }
  })
  useEffect(() => { document.documentElement.lang = ({ en: 'en-IN', te: 'te-IN', hi: 'hi-IN', ta: 'ta-IN', kn: 'kn-IN', ml: 'ml-IN' } as const)[language] }, [language])
  const selectLanguage = (value: Language) => {
    setLanguage(value)
    try { window.localStorage.setItem('gramavoice-language', value) }
    catch { /* Language selection still works when storage is unavailable. */ }
  }
  return { language, setLanguage: selectLanguage }
}
