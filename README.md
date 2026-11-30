# GramaVoice AI

A multilingual voice-first AI assistant that helps people understand documents and fill digital forms in their own language.

**Your Voice, Your Access.** A multilingual, voice-first assistant for understanding public services and preparing clear next steps.

> Hackathon prototype for the Scaler � Wispr Flow Hackathon Round 2. This is not an official government service and it does not submit applications or complaints.

## Overview

Public-service processes can be difficult to navigate when instructions are complex, a person is not comfortable typing, or official information is not available in their preferred language. GramaVoice lets people describe what they need in English, Telugu, Hindi, Tamil, Kannada, or Malayalam and helps them take a practical next step.

The prototype is designed for rural and semi-urban residents, older adults, first-time smartphone users, and people with limited digital literacy. It aims to reduce the effort needed to understand a process; it does not replace an official department, legal adviser, or community service worker.

## Features

- Six selectable response and voice locales: English (en-IN), Telugu (te-IN), Hindi (hi-IN), Tamil (ta-IN), Kannada (kn-IN), and Malayalam (ml-IN). Core interface copy is currently English with Telugu in some panels.
- Browser speech recognition with editable transcripts and a text fallback.
- Browser text-to-speech, when a matching device voice is installed.
- Complaint drafting with follow-up questions, an editable draft, copy, and `.txt` download.
- General public-service guidance with location follow-ups and a notice to verify requirements with official sources.
- Schema-driven form assistance using detected or sample fields, editable answers, required-field checks, progress, review, session draft save/resume, read aloud, copy, download, and print. It is not submitted anywhere.
- Camera capture, image upload, PDF preview, and image/PDF analysis through Gemini multimodal input. Files are sent only when the user presses Analyze; the backend validates and processes them in memory.
- Document summaries, extracted text, source-grounded dates/actions, detected form fields, and follow-up Q&A using compact extracted context.
- Task routing from common requests in the general assistant, with a visible task switcher.
- Switch between Live AI and Demo Mode at any time. Demo Mode runs local sample responses without calling Gemini, including Telugu/English voice-guided forms, bank and government application guidance, complaint drafting, and sample document explanations. Uploaded files are not read in Demo Mode, and sample output is labeled.
- Session-only workflow state. The language preference is stored locally in the browser.

## Problem and proposed solution

People can face language barriers, typing difficulty, limited familiarity with smartphone forms, and confusing government procedures. Some consequently depend on intermediaries to understand routine next steps.

GramaVoice offers a voice-first way to describe a need, receive plain-language assistance, and prepare a draft or checklist. The user reviews all generated content and decides what to do with it.

## Technology and architecture

- **Frontend:** React, TypeScript, Vite, and Lucide icons.
- **Backend:** Node.js and Express.
- **AI:** Google Gemini API through the official `@google/genai` SDK. The default is `gemini-3.5-flash-lite`; override it with `AI_MODEL`.
- **Voice:** browser Web Speech recognition and browser Speech Synthesis. GramaVoice sends recognized text to Gemini after the user submits it. Depending on browser implementation, speech recognition itself may be processed by the browser vendor.
- **Containers:** Docker Compose, with one frontend and one backend service.

```mermaid
flowchart LR
  Person[User] --> UI[React app]
  UI -->|Selected language, text, and user-selected files| API[Express API]
  API -->|Validated prompt, no app-side history storage| Gemini[Gemini API]
  Gemini --> API --> UI
  UI -->|Browser speech recognition and speech synthesis| Device[Browser voice APIs]
```

Conversation history is held in frontend memory for the current task and included with follow-up requests. The backend does not create accounts or save a conversation database. Requests sent to Gemini are subject to the provider's handling and retention policies.

## User workflows

1. Start in the general assistant or select a task from the home page or sidebar.
2. Choose one of the six available language locales, then type or speak. Speech recognition is optional.
3. Review and edit recognized text before sending it.
4. Choose Live AI for Gemini responses or Demo Mode for local sample demonstrations. Switching modes does not clear the current conversation, selected document, or form answers.
5. Answer one follow-up question at a time when the assistant needs more context.
6. Upload a document from the camera, image picker, or PDF picker, review it, then choose Analyze to send it for processing. PDF files are limited to 8 MB; images are compressed in the browser where supported. Demo Mode does not inspect uploaded files.
7. Ask document questions, use detected fields in the form workflow, and review the draft. Saved form values use session storage only when Save draft is selected.
8. Start a new task to clear the previous task's conversation and form/document state.

## Supported languages and voice

The app provides selectable English (`en-IN`), Telugu (`te-IN`), Hindi (`hi-IN`), Tamil (`ta-IN`), Kannada (`kn-IN`), and Malayalam (`ml-IN`) response locales. Speech recognition and speech synthesis use browser APIs and available device voices; support varies by browser and OS. A missing voice or denied permission leaves text controls available. Microphone and camera permissions are requested only when the user activates those controls. The main interface copy is still English, with Telugu in selected panels.

## AI and public-service information

The backend sends the selected task, language, the user's current request, and bounded conversation context to Gemini. It validates requests, limits payload sizes, and asks the model not to invent official fees, deadlines, eligibility, contacts, or URLs. The app does not browse official government sources, so all guidance is general and must be verified with the relevant department or official website. There is no government portal integration.

The configured model and provider quota affect availability. Gemini rate limits are project and model dependent; see the [AI Studio usage and rate-limit dashboard](https://ai.dev/rate-limit). When the backend detects quota exhaustion, it blocks further provider requests until the next UTC day and returns a friendly error; switch to Demo Mode to continue with clearly labeled sample responses. Live AI retry is available, and switching modes does not clear in-progress work.

## API endpoints

All endpoints are served from `http://localhost:5000` during local development and Compose use.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Service status, configured-model name, and whether a Gemini key is configured. Never returns the key. |
| `POST` | `/api/assistant` | General assistant and application/email drafting. |
| `POST` | `/api/complaint` | Complaint drafting. |
| `POST` | `/api/guidance` | General government-service guidance. |
| `POST` | `/api/form-assistance` | Conversational help for the sample form. |
| `POST` | `/api/document-explanation` | Explain compact document context and answer follow-up questions. |
| `POST` | `/api/ai/image` | Analyze a validated JPG, PNG, or WEBP image. |
| `POST` | `/api/ai/document` | Analyze a validated PDF, including scanned pages where supported by Gemini. |

POST bodies use JSON with `message`, a supported language name or locale, and optional `conversationHistory`. Form assistance accepts validated `formSchema`, `formValues`, and `activeFieldId`. The multimodal endpoints accept JSON base64 file content up to 8 MB and check the file signature against its MIME type. No uploaded file is written to disk; the browser can retain a compact extracted text context for follow-up questions. Requests are limited to 60 per IP per 15 minutes in a single backend process.

## Repository layout

```text
.
+-- backend/
�   +-- Dockerfile
�   +-- middleware/       # Validation, errors, request throttling
�   +-- routes/           # API route handlers
�   +-- services/         # Gemini and task-specific logic
�   +-- src/server.js
�   +-- test/              # API tests
�   +-- .env.example
+-- frontend/
�   +-- Dockerfile
�   +-- src/components/   # UI and workflow panels
�   +-- src/hooks/        # Language and browser voice APIs
�   +-- src/services/     # Backend client
�   +-- test/             # Task-routing tests
+-- docs/
�   +-- demo-video-script.md
�   +-- pitch-deck-content.md
+-- docker-compose.yml
+-- .env.example
```

## Prerequisites

- Node.js 20 or later and npm. Node 22 is used in Docker.
- A Gemini API key from Google AI Studio for AI responses.
- Docker Engine and the Docker Compose v2 plugin for the container workflow.
- A current browser. Chrome or Edge generally has the broadest Web Speech API support; text entry works when voice recognition does not.

## Environment variables

| Variable | Required | Default | Used by |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | For AI replies | Empty | Backend only; never put this in a `VITE_*` variable. |
| `AI_MODEL` | No | `gemini-3.5-flash-lite` | Backend model ID. |
| `PORT` | No | `5000` | Backend listen port. |
| `FRONTEND_URL` | No | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed browser origins. |
| `VITE_API_URL` | No | `http://localhost:5000` | Frontend API origin. It is public configuration, not a secret. |
| `VITE_MAX_DOCUMENT_FILE_BYTES` | No | `8388608` | Frontend document upload limit in bytes. Use `3145728` when the backend runs on Vercel. |

The root `.env.example` is for Docker Compose. The backend `.env.example` is for running the backend directly. Copy the relevant example and add the key locally; `.env` files are ignored by Git.

## Run locally

From the project directory, install dependencies once:

```sh
npm install
```

Create `backend/.env` from its example and add your key:

```sh
cp backend/.env.example backend/.env
```

In PowerShell, use `Copy-Item backend/.env.example backend/.env` instead of `cp` if needed. Edit `backend/.env` and set `GEMINI_API_KEY`.

Start each service in its own terminal, from the project root:

```sh
npm run start
```

```sh
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Check the API at [http://localhost:5000/api/health](http://localhost:5000/api/health). A missing key does not stop the app from starting; AI requests return a configuration error while non-AI UI remains available.

## Run with Docker Compose

Docker Compose starts the frontend at port `5173` and backend at port `5000`. The browser calls `http://localhost:5000` directly; the Compose service name `backend` is not browser-resolvable.

```sh
cp .env.example .env
```

On PowerShell:

```powershell
Copy-Item .env.example .env
```

Edit `.env` only if you want Live AI; leave `GEMINI_API_KEY` blank to use the app and Demo Mode without an API key. Then run:

```sh
docker compose up --build
```

Visit [http://localhost:5173](http://localhost:5173) and check [http://localhost:5000/api/health](http://localhost:5000/api/health). Stop with `Ctrl+C`; use `docker compose down` to remove the stopped containers. If the key is blank, containers still start but AI requests report that configuration is missing. Microphone use on localhost works in supported browsers; remote deployments require HTTPS for microphone access.

The Docker files use Debian-based Node 22 images so the correct glibc Rollup native package is available. Frontend dependencies are restored from `package-lock.json`; the Docker image also installs the matching `@rollup/rollup-linux-x64-gnu` package because of npm optional-dependency behavior. It does not require a developer's existing `node_modules`.

On Windows PowerShell, if `npm.ps1` is blocked by execution policy, use `npm.cmd test`, `npm.cmd run build`, `npm.cmd run dev`, and `npm.cmd run start` for the local commands above.

## Deploy on Vercel

Create two Vercel projects connected to this repository:

**Backend project**

- Root Directory: `backend`
- Framework Preset: Other
- Node.js version: `22.x`
- Build Command and Output Directory: leave empty
- Install Command: use Vercel's automatic detection
- Set `GEMINI_API_KEY` as a backend-only Vercel Environment Variable. Optionally set `AI_MODEL`.
- Set `FRONTEND_URL` to the frontend project's exact production origin, such as `https://your-frontend.vercel.app`. Add a stable preview origin only if previews need API access.

The backend's `vercel.json` sends requests to the Express function in `api/index.js`. The function duration is set to 70 seconds to allow for the AI request timeout; the Vercel plan must permit that duration.

**Frontend project**

- Root Directory: `frontend`
- Framework Preset: Vite
- Set `VITE_API_URL` to the backend project's origin, without an `/api` suffix.
- Set `VITE_MAX_DOCUMENT_FILE_BYTES=3145728` to keep browser uploads within the Vercel Functions request-body limit. Vercel limits backend files to 3 MiB; local Docker keeps the 8 MiB limit.
- `frontend/vercel.json` pins the Vite build/output settings and installs the Linux Rollup package explicitly to work around npm's optional-dependency issue.

Do not put the Gemini key in a `VITE_*` variable or commit it to the repository.

## Tests and build

```sh
npm test
npm run build
```


npm test runs Node's built-in frontend task-routing tests and backend API/service tests. Backend tests use mocked AI services and do not consume Gemini quota. There is no browser automation or lint script configured. Live AI requests use the configured API key and may consume its quota.

## Screenshots

Add current screenshots before publishing, for example:

- `docs/screenshots/home.png` � home and language selection.
- `docs/screenshots/complaint.png` � editable complaint draft.
- `docs/screenshots/guidance.png` � service guidance and verification notice.
- `docs/screenshots/form.png` � sample form review.
- `docs/screenshots/document.png` � document explanation.

Do not include API keys, private user text, or personal data in screenshots.

## Security and privacy

- Keep `GEMINI_API_KEY` in `backend/.env` or the server's secret configuration. It is not sent to the browser.
- `.env`, local overrides, build outputs, dependencies, and TypeScript build metadata are Git-ignored.
- Express applies JSON body limits, field validation, rate limiting, a restricted CORS allowlist, safe error messages, and disables the `X-Powered-By` header.
- User text is not logged or written to an application database. Requests sent to Gemini leave the device; do not paste passwords, OTPs, bank details, identity numbers, or confidential document text.
- Images and PDFs are uploaded only after user action, validated by MIME signature and size, and processed in memory. Scanned PDF support depends on the model response and document quality.
- Browser language preference is stored in local storage when available. Conversations and form answers remain in frontend memory for the current task; form values are saved in session storage only after the user selects Save draft.
- The in-memory rate limiter is intended for a single-process prototype. Production deployment behind proxies or multiple replicas needs trusted-proxy configuration and a shared rate-limit store.

## Limitations and future scope

- Government information is general, not live-verified or official. No government portal, complaint channel, or application status service is connected.
- The form workflow is a sample only. It never submits to an external portal.
- Document extraction can be incomplete, especially for blurry or complex scans. AI explanations are not legal advice and should be checked against the source.
- Speech recognition and speech synthesis depend on browser support, installed voices, permissions, and internet connection. Speech recognition may be processed by the browser vendor; check that vendor's privacy terms.
- AI requires internet access and available model quota. Accuracy and provider availability are not guaranteed.
- Possible future work: official-source retrieval with citations, consent-based portal integrations, supported document extraction, usability testing with target communities, and deployment monitoring with privacy safeguards.

## Hackathon and submission status

This repository contains the prototype, Docker configuration, README, a seven-slide pitch outline, and a 3�5 minute recording script. A public GitHub URL, YouTube recording, pitch presentation file, and deployment URL still need to be created by the project owner. Do not describe estimates or pilot plans as measured impact.

### Publish to GitHub

This checkout currently has no `.git` directory or configured remote. After creating an empty public repository, run these commands from the project root. Replace the placeholder URL with your repository URL:

```sh
git init
git add .
git commit -m "Build GramaVoice AI hackathon prototype"
git branch -M main
git remote add origin <your-repository-url>
git push -u origin main
```

If you already have a Git repository or remote, inspect it with `git status` and `git remote -v`; do not replace an existing remote. Review staged files before committing and confirm no `.env` file or secret is included.

### Submission checklist

- [ ] Create and publish the public GitHub repository.
- [ ] Clone it into a clean folder and verify local and Docker setup.
- [ ] Add screenshots with synthetic data.
- [ ] Record and publish the walkthrough at the script in `docs/demo-video-script.md`.
- [ ] Turn `docs/pitch-deck-content.md` into a presentation and review all claims.
- [ ] Add the YouTube URL and any optional deployment URL to the submission.
