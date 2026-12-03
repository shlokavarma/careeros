# NEXTWARD — AI-Powered Career Operating System

**Your Future, Connected.**

NEXTWARD guides students from career confusion to career clarity through a unified **Career Intelligence Graph** connecting career discovery, dynamic study roadmaps, skill verification, portfolio projects, curated opportunities, evidence-grounded resumes, job analysis, mock interviews, and a human-in-the-loop AI Career Agent.

---

## Core Architecture

### The Career Intelligence Graph

Every module reads and writes to one normalized relational state:

```
Career Goals -> Required Skills -> Learning Resources -> Projects -> Evidence -> Opportunities -> Professional Profile -> Job Readiness
```

- **Skill Evidence Tiers**: Skills distinguish `self_reported` (0.60x), `assessment_verified` (0.85x), and `project_demonstrated` (1.00x).
- **Explainable Career Readiness**: Calculated deterministically across 5 weighted pillars (Required Skills 35%, Project Evidence 25%, Roadmap Milestones 20%, Professional Identity 10%, Interview Prep 10%) with exact formulas shown in the UI.
- **Next Best Action Engine**: Surfaces the highest-leverage next step based on onboarding state, 14-day opportunity deadlines, active milestones, unfinished projects, and top skill gaps.
- **Career Digital Twin**: Simulates switching paths (e.g. Full Stack -> Applied ML) using verified skill carryover and estimated bridge hours.

### Eight Connected Modules

1. **Discover**: Interactive assessment, explainable recommendations, side-by-side career comparison, and skill-gap breakdown.
2. **Roadmap**: Dynamic study plan calibrated to weekly hours (`4–30 hrs/wk`), prerequisite skill tree, daily tasks, and completion tracking.
3. **Learn & Upskill**: Curated verified resources, difficulty/revision filters, AI Concept Explainer, and verification quizzes.
4. **Build & Showcase**: Scoped project ideas, milestone checklists, GitHub repo linking, AI architecture feedback, and automated portfolio showcase.
5. **Opportunities**: 8 categories (`hackathon`, `competition`, `scholarship`, `workshop`, `conference`, `open_source`, `certification`, `innovation`) clearly labeled `Verified Program` vs `Curated Sample`, with AI preparation checklists.
6. **Professional Identity**: Grounded ATS resume builder (flags unverified claims), role tailoring, print-to-PDF export, and user data export/deletion.
7. **Internships & Jobs**: Job description skill-gap analyzer, application tracker, roadmap-linked prep schedule, and Technical/Behavioral AI Mock Interview Studio.
8. **NEXTWARD AI Career Agent**: Reads the full Career Intelligence Graph, explains why actions are recommended, and requires explicit user confirmation (`Approve & Apply` / `Decline`) before mutating roadmaps, projects, or resumes.

---

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and optionally configure `GEMINI_API_KEY` (when omitted or unavailable, NEXTWARD transparently labels deterministic fallback outputs).
3. Start development server on port `3000`:
   ```bash
   npm run dev
   ```
4. Run typecheck, tests with coverage, and production build:
   ```bash
   npm run lint
   npm run test:coverage
   npm run build
   ```

---

## Google Cloud Run Deployment

1. Store `GEMINI_API_KEY` and `SESSION_SECRET` in Google Secret Manager (never commit secrets).
2. Build and deploy container:
   ```bash
   gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/nextward
   gcloud run deploy nextward \
     --image gcr.io/YOUR_PROJECT_ID/nextward \
     --platform managed \
     --region us-central1 \
     --allow-unauthenticated \
     --set-secrets="GEMINI_API_KEY=GEMINI_API_KEY:latest,SESSION_SECRET=SESSION_SECRET:latest"
   ```
3. Verify health check at `/api/health`.
4. Note on persistence: Embedded SQLite (`./data/nextward.db`) works out-of-the-box for single-instance/demo deployments; for multi-instance Cloud Run autoscaling, mount a persistent Cloud Storage volume or migrate `src/server/db.ts` to Cloud SQL PostgreSQL.

---

## Two-Minute Hackathon Demo Script

1. **Launch Demo Mode**: Click **Launch Demo Mode (Maya Lin · 1st-Year CS)** on the entrance screen.
2. **Command Center**: Highlight *"Where am I now? / Where do I want to go? / What should I do next?"*, the Explainable Readiness formula breakdown, and the Career Digital Twin simulator.
3. **Interconnected Evidence Loop**:
   - Open **03. Learn & Upskill** -> pass a quick Skill Verification Quiz (`assessment_verified`).
   - Open **04. Build & Showcase** -> complete `"Coursework Deadline & API Sync Companion"` (`project_demonstrated` + automatic achievement & portfolio update).
4. **Downstream Synchronization**:
   - Open **06. Identity & ATS** -> click **Sync Resume from Verified Evidence** and note zero grounding warnings.
   - Open **08. Career Agent** -> ask *"Add a roadmap milestone for automated testing"* and click **Approve & Apply** to demonstrate human-in-the-loop tool execution.
