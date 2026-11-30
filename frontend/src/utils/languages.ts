import type { Language } from '../types'

export const languageConfig: Record<Language, { code: string; label: string; nativeLabel: string; backendName: import('../types').LanguageName; voiceHints: string[] }> = {
  en: { code: 'en-IN', label: 'English', nativeLabel: 'English', backendName: 'English', voiceHints: ['en-IN', 'en-GB', 'en-US', 'en-AU'] },
  te: { code: 'te-IN', label: 'Telugu', nativeLabel: 'తెలుగు', backendName: 'Telugu', voiceHints: ['te-IN', 'te'] },
  hi: { code: 'hi-IN', label: 'Hindi', nativeLabel: 'हिन्दी', backendName: 'Hindi', voiceHints: ['hi-IN', 'hi'] },
  ta: { code: 'ta-IN', label: 'Tamil', nativeLabel: 'தமிழ்', backendName: 'Tamil', voiceHints: ['ta-IN', 'ta'] },
  kn: { code: 'kn-IN', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', backendName: 'Kannada', voiceHints: ['kn-IN', 'kn'] },
  ml: { code: 'ml-IN', label: 'Malayalam', nativeLabel: 'മലയാളം', backendName: 'Malayalam', voiceHints: ['ml-IN', 'ml'] },
}
