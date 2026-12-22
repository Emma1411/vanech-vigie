import hashlib
import json
from typing import Literal

from fastapi import HTTPException, Request
from pydantic import BaseModel, Field, model_validator

from app.api.scans import demo


class Subject(BaseModel):
    url: str | None = Field(default=None, max_length=2048)
    incident: Literal["script", "nameserver", "header", "certificate"] | None = None

    @model_validator(mode="after")
    def exactly_one(self) -> "Subject":
        if (self.url is None) == (self.incident is None):
            raise ValueError("Fournir url ou incident")
        return self


async def load_report(subject: Subject, request: Request) -> str:
    if subject.incident:
        result = demo(subject.incident)
    else:
        digest = hashlib.sha256(subject.url.encode()).hexdigest()
        stored = await request.app.state.redis.get(f"result:{digest}")
        if not stored:
            raise HTTPException(404, "Relancez le scan avant de demander une analyse")
        result = json.loads(stored)

    def trim(items: list[dict]) -> list[dict]:
        return [{**item, "detail": item["detail"][:200]} for item in items[:20]]

    data = {
        "host": result["snapshot"]["host"][:253],
        "score": result["score"],
        "findings": trim(result["findings"]),
        "changes": trim(result["changes"]),
        "has_reference": result["has_reference"],
    }
    return json.dumps(data, ensure_ascii=False)
