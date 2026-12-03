# NEXTWARD Architecture & Database Documentation

## System Layers

| Layer | Files | Responsibility |
| --- | --- | --- |
| Domain & Calculations | `src/shared/careerEngine.ts`, `src/shared/types.ts` | Deterministic readiness formulas, skill gaps, next best action, resume grounding audit, Digital Twin simulation |
| Validation & Sanitization | `src/shared/validation.ts` | Strict Zod schemas, `http/https` URL allowlist, prompt-injection tag stripping |
| Persistence | `src/server/db.ts`, `src/server/seedDemo.ts` | Normalized 19-table SQLite schema (`node:sqlite` with `PRAGMA foreign_keys = ON` and parameterized queries) |
| Security & Auth | `src/server/security.ts` | `scrypt` password hashing with per-user salts, `timingSafeEqual`, HMAC-SHA256 Bearer tokens, rate limiters, security headers |
| AI Orchestration | `src/server/aiService.ts` | Server-only `@google/genai` (`gemini-4-hydrogen`), `responseSchema` JSON validation, TTL cache, timeouts, retries, explicit deterministic fallbacks |
| HTTP API | `src/server/app.ts`, `server.ts` | REST endpoints, ownership checks, Vite dev middleware & production static serving |
| UI & Accessibility | `src/App.tsx`, `src/components/*` | React 19 SPA, Tailwind CSS v4 dual theme, Recharts, `Ctrl+K` Command Palette, WCAG 2.2 AA landmarks & reduced-motion support |

## Normalized Database Schema (19 Tables)

1. `users`
2. `student_profiles`
3. `career_goals`
4. `skills`
5. `assessments`
6. `roadmaps`
7. `milestones`
8. `learning_resources`
9. `learning_progress`
10. `projects`
11. `project_evidence`
12. `opportunities`
13. `saved_opportunities`
14. `resumes`
15. `job_applications`
16. `interview_sessions`
17. `ai_conversations`
18. `achievements`
19. `notifications`
