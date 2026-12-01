import os
import re
import time
from collections import defaultdict
from typing import Literal, Optional

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="Teron AI Backend", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("ALLOWED_ORIGINS", "*").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Simple in-memory sliding window rate limiter (per IP)
RATE_LIMIT_WINDOW_SEC = 60
RATE_LIMIT_MAX_REQ = int(os.getenv("RATE_LIMIT_MAX_REQ", "30"))
_request_log: dict[str, list[float]] = defaultdict(list)

SAFE_PATH_RE = re.compile(r"^[a-zA-Z0-9._\-/]+$")


def validate_safe_path(path: str) -> bool:
    if not path or path.startswith("/") or ".." in path or "\\" in path:
        return False
    return bool(SAFE_PATH_RE.match(path))


def enforce_rate_limit(client_ip: str) -> None:
    now = time.time()
    recent = [t for t in _request_log[client_ip] if now - t < RATE_LIMIT_WINDOW_SEC]
    if len(recent) >= RATE_LIMIT_MAX_REQ:
        raise HTTPException(status_code=429, detail="Rate limit exceeded. Try again shortly.")
    recent.append(now)
    _request_log[client_ip] = recent


class FileItem(BaseModel):
    path: str
    content: str


class GenerateRequest(BaseModel):
    provider: Literal["gemini", "openai", "anthropic", "ollama"]
    model: str
    prompt: str = Field(..., min_length=1, max_length=12000)
    files: list[FileItem] = []
    ollama_base_url: Optional[str] = "http://localhost:11434"


@app.get("/health")
def health():
    return {"status": "ok", "service": "teron-backend"}


@app.post("/api/validate-paths")
def validate_paths(files: list[FileItem]):
    invalid = [f.path for f in files if not validate_safe_path(f.path)]
    return {"valid": len(invalid) == 0, "invalid_paths": invalid}


@app.post("/api/ai/generate")
async def proxy_ai_generate(payload: GenerateRequest, request: Request):
    enforce_rate_limit(request.client.host if request.client else "unknown")

    for f in payload.files:
        if not validate_safe_path(f.path):
            raise HTTPException(status_code=400, detail=f"Invalid file path: {f.path}")

    async with httpx.AsyncClient(timeout=60.0) as client:
        if payload.provider == "gemini":
            api_key = os.getenv("GEMINI_API_KEY")
            if not api_key:
                raise HTTPException(status_code=400, detail="GEMINI_API_KEY not configured on server.")
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{payload.model}:generateContent?key={api_key}"
            resp = await client.post(
                url,
                json={"contents": [{"role": "user", "parts": [{"text": payload.prompt}]}]},
            )
            if resp.status_code >= 400:
                raise HTTPException(status_code=resp.status_code, detail=resp.text)
            return resp.json()

        if payload.provider == "openai":
            api_key = os.getenv("OPENAI_API_KEY")
            if not api_key:
                raise HTTPException(status_code=400, detail="OPENAI_API_KEY not configured on server.")
            resp = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {api_key}"},
                json={
                    "model": payload.model,
                    "messages": [{"role": "user", "content": payload.prompt}],
                },
            )
            if resp.status_code >= 400:
                raise HTTPException(status_code=resp.status_code, detail=resp.text)
            return resp.json()

        raise HTTPException(status_code=400, detail=f"Provider {payload.provider} not enabled on proxy.")
