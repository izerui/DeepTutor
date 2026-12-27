"""Progress of the account's long jobs: books, knowledge bases, imports."""

from __future__ import annotations

import asyncio

from fastapi import APIRouter

from deeptutor.services.jobs import list_jobs

router = APIRouter()


@router.get("")
async def jobs() -> dict:
    return {"jobs": await asyncio.to_thread(list_jobs)}
