"""How long the learner studied each day, by way of learning.

The browser reports short stretches while a study page is in front of the
learner and in use; this adds them up per calendar day of the learner's own
clock. It belongs to the account and is shown to nobody else.
"""

from __future__ import annotations

from contextlib import closing
from datetime import date, timedelta
from pathlib import Path
import sqlite3
from typing import Any, Literal, get_args

from deeptutor.utils.secret_files import ensure_private_directory

StudyWay = Literal["course", "path", "book", "reading", "practice", "chat", "writing"]
WAYS: tuple[str, ...] = get_args(StudyWay)
#: The longest stretch one report may claim; the browser sends one a minute.
MAX_STRETCH = 300
_DAY = 24 * 3600


class StudyTimeStore:
    def __init__(self, path: Path):
        self.path = path

    def _connect(self) -> sqlite3.Connection:
        ensure_private_directory(self.path.parent)
        connection = sqlite3.connect(self.path, timeout=10)
        connection.execute(
            "CREATE TABLE IF NOT EXISTS study_time ("
            "day TEXT NOT NULL, way TEXT NOT NULL, seconds INTEGER NOT NULL,"
            " PRIMARY KEY(day, way))"
        )
        return connection

    def add(self, day: date, way: str, seconds: int) -> None:
        seconds = max(0, min(int(seconds), MAX_STRETCH))
        if not seconds:
            return
        with closing(self._connect()) as connection, connection:
            connection.execute("BEGIN IMMEDIATE")
            # Several windows can report at once; a day still has 24 hours.
            (used,) = connection.execute(
                "SELECT COALESCE(SUM(seconds), 0) FROM study_time WHERE day=?", (day.isoformat(),)
            ).fetchone()
            seconds = min(seconds, _DAY - used)
            if seconds > 0:
                connection.execute(
                    "INSERT INTO study_time VALUES (?,?,?)"
                    " ON CONFLICT(day, way) DO UPDATE SET seconds = seconds + excluded.seconds",
                    (day.isoformat(), way, seconds),
                )

    def read(self, today: date, days: int) -> dict[str, Any]:
        """The last ``days`` days up to ``today``, empty ones included, and the streak."""

        totals: dict[str, dict[str, int]] = {}
        if self.path.exists():
            with closing(self._connect()) as connection:
                for day, way, seconds in connection.execute(
                    "SELECT day, way, seconds FROM study_time WHERE day <= ?", (today.isoformat(),)
                ):
                    totals.setdefault(day, {})[way] = seconds
        listed = [today - timedelta(days=back) for back in range(days - 1, -1, -1)]
        return {
            "days": [
                {
                    "date": day.isoformat(),
                    "seconds": sum(totals.get(day.isoformat(), {}).values()),
                    "ways": totals.get(day.isoformat(), {}),
                }
                for day in listed
            ],
            **_streaks({date.fromisoformat(day) for day in totals}, today),
        }


def _streaks(studied: set[date], today: date) -> dict[str, int]:
    # Not having studied yet today does not break yesterday's streak.
    current, day = 0, today if today in studied else today - timedelta(days=1)
    while day in studied:
        current, day = current + 1, day - timedelta(days=1)
    longest = run = 0
    previous: date | None = None
    for day in sorted(studied):
        run = run + 1 if previous == day - timedelta(days=1) else 1
        longest, previous = max(longest, run), day
    return {"streak": current, "longest_streak": longest}


def get_study_time_store() -> StudyTimeStore:
    from deeptutor.multi_user.paths import get_account_path_service

    return StudyTimeStore(
        get_account_path_service().get_runtime_state_dir() / "study-time" / "study_time.sqlite"
    )
