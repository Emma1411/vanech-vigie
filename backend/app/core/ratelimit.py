from fastapi import HTTPException
from redis.asyncio import Redis


async def hit(redis: Redis, key: str, limit: int, window: int) -> None:
    async with redis.pipeline(transaction=True) as pipe:
        pipe.incr(key)
        pipe.expire(key, window, nx=True)
        count, _ = await pipe.execute()
    if count > limit:
        raise HTTPException(429, "Trop de requêtes", headers={"Retry-After": str(window)})
