"""The bell's list of long jobs reads each feature's own records."""

from __future__ import annotations

from datetime import datetime, timedelta
import time
from types import SimpleNamespace

from fastapi import FastAPI
from fastapi.testclient import TestClient
import pytest

from deeptutor.api.routers import jobs as jobs_router
from deeptutor.book.models import Book, BookStatus, PageStatus
from deeptutor.reading.catalog_models import IngestionStatus, MaterialRecord, SourceKind
from deeptutor.services import jobs


def _iso(ago: float = 0) -> str:
    return (datetime.now() - timedelta(seconds=ago)).isoformat()


def _book(status: BookStatus, *, live: bool = False, started: float | None = None, can_edit: bool = True, **extra):
    now = time.time()
    book = Book(id=extra.pop("id", "bk_1"), title="Limits", status=status, updated_at=extra.pop("updated_at", now),
                metadata={} if started == 0 else {"compile_started_at": started or now - 60})
    pages = [SimpleNamespace(status=status) for status in
             (PageStatus.READY, PageStatus.PARTIAL, PageStatus.GENERATING, PageStatus.PENDING)]
    engine = SimpleNamespace(storage=SimpleNamespace(list_pages=lambda _id: pages), is_worker_live=lambda _id: live)
    return book, SimpleNamespace(engine=engine, can_edit=can_edit)


@pytest.fixture
def sources(monkeypatch):
    """Three empty features; a test fills the ones it needs."""
    state = SimpleNamespace(books=[], kbs={}, materials=[])
    monkeypatch.setattr("deeptutor.multi_user.book_access.accessible_books", lambda: state.books)
    monkeypatch.setattr(
        "deeptutor.multi_user.knowledge_access.current_kb_manager",
        lambda: SimpleNamespace(_load_config=lambda: {"knowledge_bases": state.kbs}),
    )
    monkeypatch.setattr(
        "deeptutor.reading.catalog_store.ReadingCatalogStore",
        lambda: SimpleNamespace(list_materials=lambda limit: state.materials),
    )
    return state


def test_a_book_being_written_counts_its_finished_pages(sources):
    sources.books = [_book(BookStatus.COMPILING, live=True)]
    [job] = jobs.list_jobs()
    assert (job["kind"], job["target"], job["status"]) == ("book", "bk_1", "running")
    assert (job["done"], job["total"], job["percent"]) == (2, 4, 50)


def test_a_book_whose_worker_is_gone_is_not_reported_as_running(sources):
    sources.books = [_book(BookStatus.COMPILING, live=False)]
    assert jobs.list_jobs()[0]["status"] == "stopped"


def test_books_that_were_never_generated_or_belong_to_others_are_left_out(sources):
    sources.books = [
        _book(BookStatus.READY, started=0),
        _book(BookStatus.COMPILING, live=True, can_edit=False),
        _book(BookStatus.READY, updated_at=time.time() - 2 * jobs.RECENT_SECONDS),
        _book(BookStatus.DRAFT),
    ]
    assert jobs.list_jobs() == []


def test_knowledge_bases_report_their_snapshot(sources):
    sources.kbs = {
        "math": {"progress": {"stage": "processing_file", "percent": 40, "current": 2, "total": 5,
                              "timestamp": _iso(), "started_at": _iso(30)}},
        "old": {"progress": {"stage": "completed", "timestamp": _iso(3 * jobs.RECENT_SECONDS)}},
        "broken": {"progress": {"stage": "error", "error": "no embedding model", "timestamp": _iso(5)}},
        "orphan": {"progress": {"stage": "initializing", "timestamp": _iso(jobs.STALE_SECONDS + 60)}},
        "plain": {"status": "ready"},
    }
    found = {job["target"]: job for job in jobs.list_jobs()}
    assert set(found) == {"math", "broken", "orphan"}
    assert (found["math"]["percent"], found["math"]["done"], found["math"]["total"]) == (40, 2, 5)
    assert found["broken"]["error"] == "no embedding model"
    assert found["orphan"]["status"] == "stopped"


def test_only_imports_that_take_time_are_jobs(sources):
    now = time.time()

    def record(mid, status, kind, **extra):
        return MaterialRecord(material_id=mid, content_id=mid, filename="", title=mid, source_kind=kind,
                              status=status, created_at=now, updated_at=now, **extra)

    sources.materials = [
        record("page", IngestionStatus.PROCESSING, SourceKind.WEB, progress=15),
        record("film", IngestionStatus.READY, SourceKind.FILE, duration_seconds=90.0),
        record("pdf", IngestionStatus.READY, SourceKind.FILE),
        record("gone", IngestionStatus.FAILED, SourceKind.WEB, error_detail="404"),
    ]
    listed = jobs.list_jobs()
    assert listed[0]["target"] == "page" and listed[0]["percent"] == 15
    assert {job["target"]: job["status"] for job in listed} == {"page": "running", "film": "done", "gone": "failed"}


def test_one_broken_feature_does_not_hide_the_others(sources, monkeypatch):
    sources.kbs = {"math": {"progress": {"stage": "processing_file", "timestamp": _iso()}}}

    def broken():
        raise OSError("disk")

    monkeypatch.setattr("deeptutor.multi_user.book_access.accessible_books", broken)
    app = FastAPI()
    app.include_router(jobs_router.router, prefix="/api/jobs")
    body = TestClient(app).get("/api/jobs").json()
    assert [job["target"] for job in body["jobs"]] == ["math"]

