# Teron Backend (Optional FastAPI Server for Public SaaS Mode)

Use this Python FastAPI service when you want server-side AI API keys, rate limiting, and path validation instead of browser-only BYOK.

## Run Locally

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Set `GEMINI_API_KEY` and/or `OPENAI_API_KEY` in your environment before starting.
