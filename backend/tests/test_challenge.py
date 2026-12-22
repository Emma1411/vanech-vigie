import asyncio

import fakeredis

from app.api.routes import get_challenge_check
from app.core.challenge import check_challenge, create_challenge


def solve(challenge: dict) -> list[str]:
    if challenge["type"] == "math":
        words = challenge["question"].split()
        return [str(int(words[2]) + int(words[4]))]
    return [number for number in challenge["options"] if int(number) % 2 == 0]


def test_challenge_single_use() -> None:
    async def run() -> None:
        redis = fakeredis.FakeAsyncRedis(decode_responses=True)
        for _ in range(20):
            challenge = await create_challenge(redis)
            challenge_id = challenge["challenge_id"]
            answer = solve(challenge)
            assert await check_challenge(redis, challenge_id, answer)
            assert not await check_challenge(redis, challenge_id, answer)

    asyncio.run(run())


def test_challenge_wrong_answer_is_consumed() -> None:
    async def run() -> None:
        redis = fakeredis.FakeAsyncRedis(decode_responses=True)
        challenge = await create_challenge(redis)
        challenge_id = challenge["challenge_id"]
        assert not await check_challenge(redis, challenge_id, ["wrong"])
        assert not await check_challenge(redis, challenge_id, solve(challenge))

    asyncio.run(run())


def test_challenge_routes_and_session_resume(client) -> None:
    challenge = client.get("/api/challenge").json()
    assert challenge["type"] in {"math", "select"}
    assert client.get("/api/session").status_code == 401

    client.app.dependency_overrides[get_challenge_check] = lambda: check_challenge
    body = {
        "turnstile_token": "ok",
        "challenge_id": challenge["challenge_id"],
        "answer": solve(challenge),
    }
    response = client.post("/api/session", json=body)
    assert response.status_code == 200
    csrf = response.json()["csrf_token"]
    assert client.get("/api/session").json()["csrf_token"] == csrf


def test_session_rejects_missing_or_invalid_challenge(client) -> None:
    client.app.dependency_overrides[get_challenge_check] = lambda: check_challenge
    missing = client.post("/api/session", json={"turnstile_token": "ok"})
    assert missing.status_code == 403

    challenge = client.get("/api/challenge").json()
    invalid = client.post(
        "/api/session",
        json={
            "turnstile_token": "ok",
            "challenge_id": challenge["challenge_id"],
            "answer": ["incorrect"],
        },
    )
    assert invalid.status_code == 403
