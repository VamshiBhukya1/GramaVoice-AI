export type AIMode = 'live' | 'demo'

export default function AIModeSwitch({ mode, onChange }: { mode: AIMode; onChange: (mode: AIMode) => void }) {
  return <div className="ai-mode-switch" role="group" aria-label="AI mode">
    <button type="button" className={mode === 'live' ? 'selected' : ''} aria-pressed={mode === 'live'} onClick={() => onChange('live')}>Live AI</button>
    <button type="button" className={mode === 'demo' ? 'selected' : ''} aria-pressed={mode === 'demo'} onClick={() => onChange('demo')}>Demo Mode</button>
  </div>
}
