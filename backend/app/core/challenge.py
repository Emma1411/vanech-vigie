import json
import secrets

from redis.asyncio import Redis


async def create_challenge(redis: Redis) -> dict:
    rng = secrets.SystemRandom()
    if rng.randrange(2):
        a, b = rng.randint(2, 9), rng.randint(2, 9)
        kind, question, options = "math", f"Combien font {a} + {b} ?", []
        answer = [str(a + b)]
    else:
        numbers = rng.sample(range(2, 20, 2), 3) + rng.sample(range(1, 20, 2), 3)
        rng.shuffle(numbers)
        kind, question = "select", "Cochez tous les nombres pairs."
        options = [str(number) for number in numbers]
        answer = [str(number) for number in numbers if number % 2 == 0]
    challenge_id = secrets.token_urlsafe(16)
    await redis.set(f"challenge:{challenge_id}", json.dumps(sorted(answer)), ex=300)
    return {"challenge_id": challenge_id, "type": kind, "question": question, "options": options}


async def check_challenge(redis: Redis, challenge_id: str, answer: list[str]) -> bool:
    # Usage unique, que la réponse soit bonne ou non.
    expected = await redis.getdel(f"challenge:{challenge_id}")
    return bool(expected) and sorted(value.strip() for value in answer) == json.loads(expected)
