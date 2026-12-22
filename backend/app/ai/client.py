import httpx2

URL = "https://api.deepseek.com/chat/completions"


class LLMError(Exception):
    pass


async def complete(
    system: str,
    user: str,
    key: str,
    model: str,
    transport: httpx2.AsyncBaseTransport | None = None,
) -> str:
    if not key:
        raise LLMError("IA non configurée")
    payload = {
        "model": model,
        "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
        "thinking": {"type": "disabled"},
        "response_format": {"type": "json_object"},
        "max_tokens": 700,
    }
    try:
        async with httpx2.AsyncClient(timeout=30, transport=transport) as client:
            response = await client.post(
                URL, json=payload, headers={"Authorization": f"Bearer {key}"}
            )
            response.raise_for_status()
            return response.json()["choices"][0]["message"]["content"]
    except (httpx2.HTTPError, KeyError, IndexError, TypeError, ValueError) as exc:
        raise LLMError("IA indisponible") from exc
