"""Shared Groq model resolution and multi-model live failover helper."""
from __future__ import annotations

import os
from pathlib import Path
from typing import Any, Dict, List, Optional

import httpx
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[2] / ".env")

DEFAULT_GROQ_FAILOVER_CHAIN = [
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
    "qwen/qwen3.8-27b",
]


def get_groq_candidate_models(preferred: Optional[str] = None) -> List[str]:
    """Return ordered deduplicated Groq model IDs prioritizing live working models."""
    raw = [
        preferred,
        os.getenv("GROQ_MODEL", "").strip(),
        *DEFAULT_GROQ_FAILOVER_CHAIN,
    ]
    seen = set()
    ordered: List[str] = []
    for item in raw:
        if not item:
            continue
        clean = item.split(":", 1)[1] if item.startswith("groq:") else item
        clean = clean.strip()
        # Skip known retired/unavailable models on this account
        if clean in ("llama-3.3-70b-versatile", "qwen/qwen3.6-27b", ""):
            continue
        if clean not in seen:
            seen.add(clean)
            ordered.append(clean)
    return ordered


def get_pydantic_candidate_models() -> List[str]:
    """Return ordered deduplicated `groq:<model>` strings for PydanticAI agents."""
    explicit = os.getenv("SAARTHI_AI_MODEL", "").strip()
    models = get_groq_candidate_models(preferred=explicit or None)
    return [f"groq:{m}" for m in models]


def groq_chat_with_failover(
    client: Any,
    *,
    messages: List[Dict[str, str]],
    temperature: float = 0.4,
    max_tokens: int = 500,
    response_format: Optional[Dict[str, Any]] = None,
    preferred_model: Optional[str] = None,
) -> Any:
    """Execute Groq chat completion, failing over across live models on 429/400/404."""
    last_exc: Optional[Exception] = None
    for model_name in get_groq_candidate_models(preferred=preferred_model):
        kwargs: Dict[str, Any] = {
            "model": model_name,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }
        if response_format is not None:
            kwargs["response_format"] = response_format
        try:
            return client.chat.completions.create(**kwargs)
        except Exception as exc:
            last_exc = exc
            if response_format is not None:
                kwargs.pop("response_format", None)
                try:
                    return client.chat.completions.create(**kwargs)
                except Exception as exc2:
                    last_exc = exc2
    if last_exc is not None:
        raise last_exc
    raise RuntimeError("No Groq models available.")


async def async_httpx_groq_with_failover(
    *,
    api_key: str,
    messages: List[Dict[str, str]],
    temperature: float = 0.5,
    max_tokens: int = 600,
    response_format: Optional[Dict[str, Any]] = None,
    preferred_model: Optional[str] = None,
    timeout: float = 25.0,
) -> Dict[str, Any]:
    """Execute async httpx call to Groq chat completions with model failover."""
    last_err = "Groq request failed"
    async with httpx.AsyncClient(timeout=timeout) as client:
        for model_name in get_groq_candidate_models(preferred=preferred_model):
            body: Dict[str, Any] = {
                "model": model_name,
                "messages": messages,
                "temperature": temperature,
                "max_tokens": max_tokens,
            }
            if response_format is not None:
                body["response_format"] = response_format
            resp = await client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                json=body,
            )
            if resp.status_code == 200:
                data = resp.json()
                if "choices" in data:
                    return data
            if response_format is not None and resp.status_code == 400:
                body.pop("response_format", None)
                resp2 = await client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json",
                    },
                    json=body,
                )
                if resp2.status_code == 200:
                    data2 = resp2.json()
                    if "choices" in data2:
                        return data2
                last_err = resp2.text[:300]
            else:
                last_err = resp.text[:300]
    raise RuntimeError(f"All Groq models failed: {last_err}")

