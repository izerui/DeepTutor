"""Study time per day: what is added, what is shown, and the streak."""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

from fastapi import FastAPI
from fastapi.testclient import TestClient
import pytest

from deeptutor.api.routers import study_time as router
from deeptutor.services.study_time import MAX_STRETCH, StudyTimeStore

TODAY = date(2026, 12, 27)


@pytest.fixture
def store(tmp_path):
    return StudyTimeStore(tmp_path / "state" / "study.sqlite")


def test_stretches_add_up_per_day_and_way(store):
    store.add(TODAY, "path", 60)
    store.add(TODAY, "path", 60)
    store.add(TODAY, "book", 30)
    store.add(TODAY - timedelta(days=1), "chat", 45)
    data = store.read(TODAY, 3)
    assert [day["seconds"] for day in data["days"]] == [0, 45, 150]
    assert data["days"][-1] == {"date": "2026-12-27", "seconds": 150, "ways": {"path": 120, "book": 30}}


def test_nothing_recorded_yet_reads_as_empty_days(store):
    assert store.read(TODAY, 7) == {
        "days": [{"date": (TODAY - timedelta(days=back)).isoformat(), "seconds": 0, "ways": {}} for back in range(6, -1, -1)],
        "streak": 0, "longest_streak": 0,
    }
    assert not store.path.exists()


def test_one_report_and_one_day_are_bounded(store):
    store.add(TODAY, "path", 10_000)
    assert store.read(TODAY, 1)["days"][0]["seconds"] == MAX_STRETCH
    for _ in range(24 * 3600 // MAX_STRETCH + 5):
        store.add(TODAY, "book", MAX_STRETCH)
    assert store.read(TODAY, 1)["days"][0]["seconds"] == 24 * 3600


def test_the_streak_waits_for_today(store):
    for back in (1, 2, 3, 6, 7, 8, 9, 10):
        store.add(TODAY - timedelta(days=back), "path", 60)
    assert (store.read(TODAY, 1)["streak"], store.read(TODAY, 1)["longest_streak"]) == (3, 5)
    store.add(TODAY, "path", 60)
    assert store.read(TODAY, 1)["streak"] == 4
    assert store.read(TODAY + timedelta(days=2), 1)["streak"] == 0


def test_the_api_takes_only_known_ways_and_today(store, monkeypatch):
    monkeypatch.setattr(router, "get_study_time_store", lambda: store)
    app = FastAPI()
    app.include_router(router.router, prefix="/api/study-time")
    client = TestClient(app)
    today = datetime.now(timezone.utc).date()
    body = {"day": today.isoformat(), "way": "path", "seconds": 60}
    assert client.post("/api/study-time", json=body).status_code == 204
    assert client.post("/api/study-time", json={**body, "way": "games"}).status_code == 422
    assert client.post("/api/study-time", json={**body, "seconds": 0}).status_code == 422
    assert client.post("/api/study-time", json={**body, "day": "2020-01-01"}).status_code == 422
    read = client.get("/api/study-time", params={"today": today.isoformat(), "days": 7}).json()
    assert len(read["days"]) == 7 and read["days"][-1]["seconds"] == 60 and read["streak"] == 1
