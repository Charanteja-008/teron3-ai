# Teron — Complete AI Website & Full-Stack Application Builder

Teron is a modular, provider-independent AI development platform combining a Dashboard, Project Explorer, Monaco Code Editor, Isolated Live Preview, Architectural Memory, Static & Runtime Error Auto-Fix, Version Checkpoints, ZIP Export, GitHub Push, Vercel Deployment, and Usage Management.

## Included Modules (All Phases)

- **Frontend Workspace (`src/`)**: React, TypeScript, Vite, Tailwind CSS, Monaco Editor, JSZip.
- **Database & Auth (`supabase/schema.sql`)**: Full PostgreSQL schema with Row Level Security (RLS).
- **AI Orchestration (`src/services/aiProviderService.ts`)**: Gemini, OpenAI, Anthropic Claude, and local Ollama (BYOK + Architectural Memory + Error Auto-Fix).
- **Integrations**: GitHub repository creation & commit push (`src/services/githubService.ts`), Vercel deployment & status polling (`src/services/vercelService.ts`), and ZIP export.
- **Optional Public SaaS Backend (`backend/`)**: Python + FastAPI server with rate limiting, safe path validation, and server-side AI proxy.

## Quick Start (Frontend)

```bash
npm install
npm run dev
```

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. Import the repository at [vercel.com](https://vercel.com/) (Framework: **Vite**).
3. Optional: add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Environment Variables and run `supabase/schema.sql` in Supabase.
