import { ArrowRight, AudioLines, FileText, ShieldCheck, Sparkles } from 'lucide-react'
import type { AIMode } from './AIModeSwitch'

export default function AboutPage({ onModeChange }: { onModeChange: (mode: AIMode) => void }) {
  return <main className="about-page">
    <section className="about-hero">
      <div className="about-hero-copy">
        <span className="about-kicker"><Sparkles size={15}/> ABOUT GRAMAVOICE AI</span>
        <h1>Public services should be easier to understand.</h1>
        <p>GramaVoice helps you make sense of documents, prepare drafts, and work through forms with clear, step-by-step support in your language.</p>
        <div className="about-actions">
          <button className="about-primary" onClick={() => onModeChange('live')}>Explore Live AI <ArrowRight size={17}/></button>
          <button className="about-secondary" onClick={() => onModeChange('demo')}>Try a guided demo</button>
        </div>
        <span className="about-note"><ShieldCheck size={15}/> You stay in control. Nothing is submitted on your behalf.</span>
      </div>
      <div className="about-hero-card" aria-label="GramaVoice guiding someone through a service">
        <div className="about-card-top"><span className="about-card-mark"><AudioLines size={20}/></span><span><b>GramaVoice AI</b><small>Here to help, step by step</small></span><span className="about-card-status">READY</span></div>
        <div className="about-card-message"><span className="about-card-avatar"><AudioLines size={16}/></span><p>What would you like help with today?</p></div>
        <div className="about-card-suggestion"><FileText size={17}/><span><b>Understand a document</b><small>Get a clear explanation in your language</small></span><ArrowRight size={16}/></div>
        <div className="about-card-foot"><span/><span>Simple guidance. Your next step.</span></div>
      </div>
    </section>

    <section className="about-principles" aria-label="What GramaVoice offers">
      <article><span className="about-principle-icon"><AudioLines size={20}/></span><h2>Speak naturally</h2><p>Use your voice or type. Ask in your own words and choose your conversation language.</p></article>
      <article><span className="about-principle-icon"><FileText size={20}/></span><h2>Get practical help</h2><p>Understand documents, prepare letters, and move through forms one step at a time.</p></article>
      <article><span className="about-principle-icon"><ShieldCheck size={20}/></span><h2>Stay in control</h2><p>Review every explanation and draft yourself. GramaVoice never submits anything for you.</p></article>
    </section>

    <section className="about-how">
      <div className="about-section-heading"><span>HOW IT WORKS</span><h2>A little clarity, one step at a time.</h2><p>Use GramaVoice as a guide while you make your own decisions.</p></div>
      <div className="about-steps">
        <article><span>01</span><h3>Tell us what you need</h3><p>Speak, type, or choose a task. You can also upload a document for help understanding it.</p></article>
        <article><span>02</span><h3>Review clear guidance</h3><p>Get explanations and draft suggestions in a format you can read, listen to, and edit.</p></article>
        <article><span>03</span><h3>Choose what happens next</h3><p>Check details against official sources, then decide what to do with your draft.</p></article>
      </div>
    </section>

    <section className="about-privacy">
      <span className="about-privacy-icon"><ShieldCheck size={22}/></span>
      <div><span>PRIVACY & TRANSPARENCY</span><h2>Your information deserves care.</h2><p>Only send a message or document when you choose to submit it. Avoid sharing PINs, passwords, or one-time codes. AI guidance can be incomplete, so verify official requirements before acting.</p></div>
    </section>
  </main>
}
