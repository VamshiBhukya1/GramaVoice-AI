# GramaVoice AI — Demo video script

**Target length:** 3–5 minutes  
**Recording setup:** use a clean browser profile and synthetic information. Live AI demonstrations require a working backend with Gemini quota. If quota is unavailable, choose Demo Mode and explicitly identify its labeled sample responses; never present sample output as live AI output.

## 0:00–0:25 — Introduction

**On screen:** Home page.

**Say:** “Hi, this is GramaVoice AI: Your Voice, Your Access. It is a hackathon prototype that helps people ask public-service questions in six Indian language locales, prepare a complaint draft, work through a detected or sample form, or understand a camera image or PDF.”

## 0:25–0:50 — The problem and product

**On screen:** Home page, then service cards.

**Say:** “Typing and official language can make digital services hard to approach. GramaVoice lets someone start with their own words. It can help prepare a next step, but it is not a government service and it does not submit forms.”

## 0:50–1:55 — Telugu voice complaint

**On screen:** Select Telugu, open complaint, press microphone. Speak clearly:

> మా ఊరిలో మూడు రోజుల నుంచి నీళ్లు రావడం లేదు. దీనికి కంప్లైంట్ రాయాలి.

**Say:** “The browser transcribes speech into editable text. I can correct the transcript before I send it.”

Edit only if the speech recognizer made an error, then submit.

**When the assistant asks for location:** answer with a synthetic place such as “గుంటూరు జిల్లాలోని రామాపురం” (“Ramapuram in Guntur district”). Wait for the live reply.

**Say:** “The assistant asks for a missing detail instead of inventing a recipient. The resulting complaint is an editable draft.”

Use **Listen**, edit one sentence, then use **Copy** and **Download .txt**. If Telugu speech recognition or a Telugu system voice is unavailable, say so and demonstrate the text fallback.

## 1:55–2:25 — English complaint

**On screen:** Start a new complaint and switch language to English. Enter:

> I want to write a complaint about garbage not being collected in my street.

**Say:** “Text entry works alongside voice. The assistant may ask for the locality or how long the issue has continued before it prepares a draft.”

Show the response only after it arrives; do not imply that the draft was filed.

## 2:25–2:55 — Government-service guidance

**On screen:** Switch to Government Services and ask:

> How can I apply for a birth certificate?

**Say:** “The guidance is general and may ask where the person is applying. It identifies common next steps, and it reminds the user to verify requirements with the official department. This prototype does not check a live government website.”

## 2:55–3:30 — Form and document assistance

**On screen:** On the home page, choose **Telugu voice-guided form** from the Demo Mode samples. Show the Telugu name-field instruction and read it aloud. Return home and select **English voice-guided form** to show the matching English instruction. These are local samples and do not call Gemini.

Next, open Document Explanation, choose Take Photo or Upload PDF, and select a synthetic sample form/notice. In Live AI, press Analyze only after previewing it. Show the extracted text, summary, and detected fields. In Demo Mode, the uploaded file is not read; show the Demo Mode label and sample notice instead.

**Say:** “This is a sample public-service request form. The fields are editable, progress is shown, and the final details can be reviewed and copied. Nothing is submitted to an external portal.”

For a text-only fallback, paste a short synthetic notice such as:

> Please submit the signed application to the local office by 30 June 2027. Bring a copy of the receipt when asking about the application.

Select any available response language and explain it. Show the summary and dates extracted from the pasted text, then use a suggested follow-up question or type one. Click **Listen** if a matching voice is available.

## 3:30–4:00 — Technology and Docker

**On screen:** Terminal and the running page.

**Say:** “The frontend is React and TypeScript. An Express backend validates requests and calls Gemini. Speech recognition and read-aloud use browser APIs. Docker Compose is configured to start the frontend on port 5173 and the backend on port 5000.”

If Docker is available, briefly show `docker compose up --build` and `/api/health`. If Docker is not available on the recording machine, show the documented setup and say the container run could not be demonstrated.

## 4:00–4:15 — Closing

**On screen:** Home page.

**Say:** “GramaVoice is an early prototype for making public-service information easier to approach by voice. The next step is usability testing with communities and improving guidance with verified official sources. Thank you.”

## Recording checklist

- [ ] Confirm backend health and test one AI request before recording.
- [ ] Check AI Studio model quota; do not make repeated retries during the demo.
- [ ] Use localhost or HTTPS for microphone permission.
- [ ] Check the browser recognizer's Telugu locale and installed Telugu speech voice; prepare text input as fallback.
- [ ] Use only synthetic names, addresses, complaints, and documents.
- [ ] Hide terminal environment values and never show `.env` or API keys.
- [ ] Show transcript editing before submission and the complaint edit/copy/download controls.
- [ ] Show the official-verification note, sample-form-not-submitted notice, and document limitations.
- [ ] Do not claim live official verification or external form submission. Do not demonstrate PDF analysis unless the backend has quota and the live request succeeds.
- [ ] Add captions and check Telugu script in the final recording.
