"""The learner's own study time per day."""

from __future__ import annotations

import asyncio
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from deeptutor.services.study_time import MAX_STRETCH, StudyWay, get_study_time_store

router = APIRouter()


def _near_today(day: date) -> date:
    """The learner's calendar day, which is at most one off the server's."""
    if abs(day - datetime.now(timezone.utc).date()) > timedelta(days=1):
        raise HTTPException(status_code=422, detail="The day must be today.")
    return day


class Stretch(BaseModel):
    day: date
    way: StudyWay
    seconds: int = Field(ge=1, le=MAX_STRETCH)


@router.post("", status_code=204)
async def add_study_time(body: Stretch) -> None:
    store = get_study_time_store()
    await asyncio.to_thread(store.add, _near_today(body.day), body.way, body.seconds)


@router.get("")
async def study_time(today: date, days: int = Query(default=30, ge=1, le=366)) -> dict:
    store = get_study_time_store()
    return await asyncio.to_thread(store.read, _near_today(today), days)
