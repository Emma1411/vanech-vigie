import httpx2

VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"


async def verify_turnstile(response_token: str, secret: str) -> bool:
    if not secret:
        return False
    try:
        async with httpx2.AsyncClient(timeout=5) as client:
            response = await client.post(
                VERIFY_URL, data={"secret": secret, "response": response_token}
            )
            response.raise_for_status()
            return response.json().get("success") is True
    except (httpx2.HTTPError, ValueError):
        return False
