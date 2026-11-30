# GramaVoice AI — Pitch deck content

Seven-slide content outline for a short hackathon pitch. Convert the outline into slides and add product screenshots only after capturing them with synthetic data. All pilot numbers below are proposed planning assumptions, not research results.

## Slide 1 — GramaVoice AI: Your Voice, Your Access

**A voice-first public-service assistant in six Indian language locales.**

Help people understand a next step, prepare a complaint draft, fill a detected form, or understand a camera image or PDF.

**Presenter:** [team / presenter names]  
**Event:** Scaler × Wispr Flow Hackathon Round 2

## Slide 2 — The problem

- Public-service instructions can be difficult to understand and vary by location.
- Typing, small screens, unfamiliar forms, and official wording create friction.
- People who are less comfortable with digital tools may need help just to identify a practical next step.
- Voice and regional-language interactions are not consistently available in existing digital journeys.

These are the problem areas the prototype is designed to address; this deck does not claim quantified prevalence or measured outcomes.

## Slide 3 — The solution

GramaVoice lets a person start with an everyday question in Telugu or English, by voice or text. It routes common requests to a focused workflow and uses Gemini to provide a response in plain language.

- General assistant and intelligent task routing.
- Complaint drafting with follow-up questions and an editable result.
- General service guidance with uncertainty and official-verification notices.
- Camera/PDF document understanding and schema-driven form assistance.
- Browser speech input and read-aloud where the device supports them.

The person stays in control: the app does not submit forms or complaints.

## Slide 4 — Product demo

**Walk through this sequence:**

1. Select Telugu and start a complaint by voice.
2. Review and edit the browser transcript before submitting it.
3. Answer the assistant's missing-location question.
4. Review the formal draft, edit it, listen, then copy or download it.
5. Ask how to apply for a birth certificate and notice that local requirements need official confirmation.
6. Show camera/PDF analysis, detected fields, and the form draft review.

Use synthetic names and places. Speech support and AI response time depend on the browser, network, model, and current quota.

## Slide 5 — Technology and architecture

- React + TypeScript + Vite frontend.
- Node.js + Express API with request validation, bounded histories, JSON limits, CORS allowlist, and rate limiting.
- Gemini API through the Google GenAI SDK. The configured default is Gemini 3.5 Flash-Lite and can be changed with `AI_MODEL`.
- Browser Web Speech APIs for speech recognition and speech synthesis. Recognized text is reviewed and submitted as text; raw microphone audio is not uploaded by this app.
- Docker Compose starts the frontend and backend services.

**Data path:** Browser UI → Express task route → Gemini → validated structured response → browser UI. The app has no user accounts or application database.

## Slide 6 — Impact and opportunity

**Who could benefit:** people who prefer voice, Telugu speakers, older adults, first-time smartphone users, and people who want help understanding public-service language.

**How to measure a pilot:**

- Completion rate for a defined set of demo tasks.
- Time and number of assistance steps needed to reach a usable draft or next-step explanation.
- User-reported clarity, confidence, and ease of use.
- Correct identification of uncertainty and need for official verification.
- Voice recognition completion versus text fallback, recorded only with informed consent.

**Pilot planning assumption, not a result:** a four-week usability pilot with two community partners and 20–30 volunteer participants could reveal workflow issues before a larger trial. These numbers are proposed for planning only; no pilot has been conducted and no impact result is measured.

**Opportunity:** organizations that help people navigate services may find value in accessible conversation tools. No market-size or willingness-to-pay study has been completed, so this deck makes no TAM or revenue claim.

## Slide 7 — Model, go-to-market, dependencies, risks, and next steps

**Possible adoption channels:** community organizations, local service centers, NGOs, educational institutions, and public-service partnerships. Start with supervised usability pilots; do not imply government endorsement.

**Possible business models to validate:** sponsored community access, institutional licensing, or funded deployments with support and accessibility services. No model is validated yet.

**Dependencies:** Gemini API and model quota; browser speech recognition; device speech-synthesis voices; internet access; hosting and uptime; accurate, current official information; and any future portal integrations.

**Risks and mitigations:**

- Incorrect or outdated guidance → keep guidance general, state uncertainty, and ask users to confirm with official sources.
- Speech or language errors → let users edit transcripts and retain text entry.
- Sensitive text shared with an AI provider → warn users, minimize collected information, avoid app-side storage, and never request credentials.
- Dependence on provider access and quota → surface errors clearly and keep workflows testable without implying AI availability.
- Public-service process differences → do not fabricate local rules or claim an official integration.

**Next steps:** test with intended users, add cited retrieval from approved official sources, evaluate language quality, and explore consent-based integrations only with appropriate partners and safeguards.
