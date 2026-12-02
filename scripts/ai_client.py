"""
Klien OpenRouter untuk script olah data SITRIA (pola sama dengan OpenRouterClient di guru-pintar).

Hanya dipakai di laptop (script batch). API key TIDAK PERNAH masuk ke frontend:
taruh di .env tanpa prefix VITE_.

    OPENROUTER_API_KEY=sk-or-...
    OPENROUTER_MODEL=deepseek/deepseek-v4.1-flash-1017   # opsional
    OPENROUTER_FAKE=true                                  # opsional: respons tiruan, tanpa API & biaya

Fitur:
  - format OpenAI-compatible (chat/completions)
  - provider resmi "deepseek" dilewati (sering overload), fallback otomatis urut harga
  - mode non-thinking (cepat & hemat)
  - retry berjenjang untuk 429 / 5xx / timeout
  - chat_json(): paksa & parse JSON (termasuk yang dibungkus ```json)
  - catat pemakaian token ke cache/ai_usage.jsonl
"""

import json
import os
import re
import time
from pathlib import Path

import requests
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")

BASE_URL = os.getenv("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1")
MODEL = os.getenv("OPENROUTER_MODEL", "deepseek/deepseek-v4.1-flash-1017")
IGNORE_PROVIDERS = [p for p in os.getenv("OPENROUTER_IGNORE_PROVIDERS", "deepseek").split(",") if p]
RETRIES = int(os.getenv("OPENROUTER_RETRIES", "3"))
USAGE_LOG = ROOT / "cache/ai_usage.jsonl"


class AiError(RuntimeError):
    pass


def is_fake():
    return os.getenv("OPENROUTER_FAKE", "").lower() in ("1", "true", "yes")


def _api_key():
    key = os.getenv("OPENROUTER_API_KEY")
    if not key:
        raise AiError("OPENROUTER_API_KEY belum diisi di .env (atau jalankan dengan OPENROUTER_FAKE=true).")
    return key


def _payload_extras():
    return {
        "provider": {
            "ignore": IGNORE_PROVIDERS,
            "allow_fallbacks": True,
            "sort": os.getenv("OPENROUTER_PROVIDER_SORT", "price"),
            "data_collection": os.getenv("OPENROUTER_DATA_COLLECTION", "deny"),
        },
        "reasoning": {"enabled": os.getenv("OPENROUTER_REASONING", "").lower() in ("1", "true")},
    }


def _record_usage(feature, model, usage):
    if not usage:
        return
    try:
        USAGE_LOG.parent.mkdir(exist_ok=True)
        with USAGE_LOG.open("a") as f:
            f.write(json.dumps({
                "at": time.strftime("%Y-%m-%dT%H:%M:%S"), "feature": feature, "model": model,
                "prompt_tokens": usage.get("prompt_tokens", 0),
                "completion_tokens": usage.get("completion_tokens", 0),
                "cost": usage.get("cost"),
            }) + "\n")
    except OSError:
        pass  # pencatatan tidak boleh menggagalkan proses


def chat(messages, *, feature="other", model=None, temperature=0.3, max_tokens=None, fake=None):
    """Kirim chat completion, kembalikan teks jawaban."""
    if is_fake():
        if fake is None:
            raise AiError("Mode fake aktif tetapi fitur ini tidak menyediakan respons tiruan.")
        return fake(messages) if callable(fake) else fake

    used = model or MODEL
    body = {**_payload_extras(), "model": used, "messages": messages, "temperature": temperature,
            "usage": {"include": True}}
    if max_tokens:
        body["max_tokens"] = max_tokens
    headers = {
        "Authorization": f"Bearer {_api_key()}",
        "HTTP-Referer": "https://github.com/sitria",
        "X-Title": "SITRIA FSTI ITK",
    }

    last = None
    for attempt in range(RETRIES + 1):
        try:
            r = requests.post(f"{BASE_URL}/chat/completions", headers=headers, json=body, timeout=300)
        except (requests.ConnectionError, requests.Timeout) as e:
            last = f"koneksi/timeout: {e}"
        else:
            if r.status_code == 200:
                data = r.json()
                content = (data.get("choices") or [{}])[0].get("message", {}).get("content")
                if not content:
                    last = f"respons kosong: {str(data)[:300]}"
                else:
                    _record_usage(feature, used, data.get("usage"))
                    return content
            elif r.status_code in (429, 500, 502, 503, 504):
                last = f"HTTP {r.status_code}: {r.text[:300]}"
            else:
                raise AiError(f"OpenRouter menolak permintaan (HTTP {r.status_code}): {r.text[:500]}")
        if attempt < RETRIES:
            time.sleep(1.5 * (2 ** attempt))
    raise AiError(f"Gagal setelah {RETRIES + 1} percobaan — {last}")


def parse_json(raw):
    """Ambil objek JSON dari teks model (boleh dibungkus ```json ... ``` atau teks lain)."""
    try:
        return json.loads(raw)
    except (json.JSONDecodeError, TypeError):
        pass
    m = re.search(r"```(?:json)?\s*(\{.*\})\s*```", raw or "", re.S)
    if m:
        try:
            return json.loads(m.group(1))
        except json.JSONDecodeError:
            pass
    start, end = (raw or "").find("{"), (raw or "").rfind("}")
    if start != -1 and end > start:
        try:
            return json.loads(raw[start:end + 1])
        except json.JSONDecodeError:
            pass
    raise AiError(f"Format JSON dari AI tidak valid: {(raw or '')[:300]}")


def chat_json(messages, *, feature="other", model=None, temperature=0.2, max_tokens=None, fake=None, retries=1):
    """chat() + parse JSON. Bila JSON rusak, ulangi sekali dengan pengingat format."""
    msgs = list(messages)
    for attempt in range(retries + 1):
        raw = chat(msgs, feature=feature, model=model, temperature=temperature, max_tokens=max_tokens,
                   fake=(lambda m: json.dumps(fake(m) if callable(fake) else fake, ensure_ascii=False)) if fake is not None else None)
        try:
            return parse_json(raw)
        except AiError:
            if attempt >= retries:
                raise
            msgs = msgs + [{"role": "assistant", "content": raw[:2000]},
                           {"role": "user", "content": "Jawaban tadi bukan JSON valid. Kirim ulang HANYA objek JSON sesuai format, tanpa teks lain."}]


def usage_summary():
    """Total token & biaya dari log pemakaian (untuk dicetak di akhir script)."""
    if not USAGE_LOG.exists():
        return None
    tot = {"calls": 0, "prompt": 0, "completion": 0, "cost": 0.0}
    for line in USAGE_LOG.read_text().splitlines():
        try:
            u = json.loads(line)
        except json.JSONDecodeError:
            continue
        tot["calls"] += 1
        tot["prompt"] += u.get("prompt_tokens") or 0
        tot["completion"] += u.get("completion_tokens") or 0
        tot["cost"] += u.get("cost") or 0
    return tot
