"""What the account's long jobs are doing, for the bell in the header.

Each feature already keeps the state of its own work: a book its pages, a
knowledge base its progress snapshot, an imported material its status. This
reads those records and nothing else, so there is no second place that could
disagree with them. Read-only, and cheap enough to be polled.
"""

from __future__ import annotations

from datetime import datetime
import logging
import time
from typing import Any

logger = logging.getLogger(__name__)

#: How long a finished job stays in the list.
RECENT_SECONDS = 24 * 3600
#: A snapshot older than this belongs to a process that is gone.
STALE_SECONDS = 6 * 3600


def _job(
    kind: str,
    target: str,
    title: str,
    status: str,
    *,
    started_at: float,
    updated_at: float,
    percent: int | None = None,
    done: int = 0,
    total: int = 0,
    error: str = "",
) -> dict[str, Any]:
    return {
        "id": f"{kind}:{target}:{int(started_at)}",
        "kind": kind,
        "target": target,
        "title": title,
        "status": status,
        "percent": None if percent is None else max(0, min(100, int(percent))),
        "done": done,
        "total": total,
        "error": error,
        "started_at": started_at,
        "updated_at": updated_at,
    }


def _timestamp(value: object) -> float:
    try:
        return datetime.fromisoformat(str(value)).timestamp()
    except (TypeError, ValueError):
        return 0.0


def _books(since: float) -> list[dict[str, Any]]:
    from deeptutor.book.models import BookStatus, PageStatus
    from deeptutor.multi_user.book_access import accessible_books

    wanted = {BookStatus.COMPILING, BookStatus.READY, BookStatus.ERROR}
    jobs = []
    for book, resolved in accessible_books():
        started = float((book.metadata or {}).get("compile_started_at") or 0.0)
        if not resolved.can_edit or not started or book.status not in wanted:
            continue
        if book.status is BookStatus.COMPILING:
            pages = resolved.engine.storage.list_pages(book.id)
            total = max(len(pages), book.page_count)
            done = sum(page.status in {PageStatus.READY, PageStatus.PARTIAL} for page in pages)
            # The manifest still says "compiling" when its worker is gone.
            live = resolved.engine.is_worker_live(book.id)
            jobs.append(_job(
                "book", book.id, book.title, "running" if live else "stopped",
                started_at=started, updated_at=book.updated_at,
                percent=done * 100 // total if total else 0, done=done, total=total,
            ))
        elif book.updated_at >= since:
            jobs.append(_job(
                "book", book.id, book.title,
                "done" if book.status is BookStatus.READY else "failed",
                started_at=started, updated_at=book.updated_at,
            ))
    return jobs


def _knowledge_bases(since: float) -> list[dict[str, Any]]:
    from deeptutor.multi_user.knowledge_access import current_kb_manager

    # Progress is written through another manager: read the file, not the cache.
    entries = current_kb_manager()._load_config().get("knowledge_bases") or {}
    jobs = []
    for name, entry in entries.items():
        progress = entry.get("progress") if isinstance(entry, dict) else None
        if not isinstance(progress, dict) or not progress.get("stage"):
            continue
        updated = _timestamp(progress.get("timestamp"))
        started = _timestamp(progress.get("started_at")) or updated
        stage = progress["stage"]
        if stage == "completed":
            status = "done"
        elif stage == "error":
            status = "failed"
        else:
            status = "running" if updated >= time.time() - STALE_SECONDS else "stopped"
        if status != "running" and updated < since:
            continue
        jobs.append(_job(
            "knowledge_base", name, name, status, started_at=started, updated_at=updated,
            percent=progress.get("percent") if status == "running" else None,
            done=int(progress.get("current") or 0), total=int(progress.get("total") or 0),
            error=str(progress.get("error") or "")[:300],
        ))
    return jobs


def _materials(since: float) -> list[dict[str, Any]]:
    from deeptutor.reading.catalog_models import IngestionStatus, SourceKind
    from deeptutor.reading.catalog_store import ReadingCatalogStore

    states = {
        IngestionStatus.QUEUED: "running",
        IngestionStatus.PROCESSING: "running",
        IngestionStatus.READY: "done",
        IngestionStatus.FAILED: "failed",
    }
    jobs = []
    for record in ReadingCatalogStore().list_materials(limit=200):
        status = states[record.status]
        if status == "running" and record.updated_at < time.time() - STALE_SECONDS:
            status = "stopped"
        if status != "running" and record.created_at < since:
            continue
        # An uploaded document is ready the moment it is uploaded: not a job.
        if status == "done" and record.source_kind is SourceKind.FILE and not record.duration_seconds:
            continue
        jobs.append(_job(
            "material", record.material_id, record.title or record.filename or record.source_url,
            status, started_at=record.created_at, updated_at=record.updated_at,
            percent=record.progress if status == "running" else None,
            error=record.error_detail[:300],
        ))
    return jobs


def list_jobs() -> list[dict[str, Any]]:
    """Running jobs first, then what ended within a day, newest first."""

    since = time.time() - RECENT_SECONDS
    jobs: list[dict[str, Any]] = []
    for read in (_books, _knowledge_bases, _materials):
        try:
            jobs.extend(read(since))
        except Exception:
            # One feature's broken record must not hide the others' progress.
            logger.warning("Could not read jobs from %s", read.__name__, exc_info=True)
    jobs.sort(key=lambda job: (job["status"] != "running", -job["updated_at"]))
    return jobs
