"""Best-effort aggregation for the course learning container."""

from __future__ import annotations

import asyncio
from collections.abc import Awaitable, Callable
import logging
from typing import Any

logger = logging.getLogger(__name__)

ResourceIndex = dict[str, dict[str, Any]]


def _as_int(value: object) -> int:
    try:
        return int(value or 0)  # type: ignore[call-overload]
    except (TypeError, ValueError):
        return 0


def _as_float(value: object) -> float:
    try:
        return float(value or 0.0)  # type: ignore[arg-type]
    except (TypeError, ValueError):
        return 0.0


def _as_text(value: object) -> str:
    enum_value = getattr(value, "value", value)
    return str(enum_value or "")


async def _safe_index(
    kind: str,
    loader: Callable[[], Awaitable[ResourceIndex]],
) -> ResourceIndex:
    try:
        return await loader()
    except Exception:
        logger.warning("Failed to enumerate course resources of kind %s", kind, exc_info=True)
        return {}


async def _knowledge_base_index() -> ResourceIndex:
    """Index visible course-compatible KBs by fixed and legacy references."""
    from deeptutor.multi_user.knowledge_access import list_visible_knowledge_bases

    rows = await asyncio.to_thread(list_visible_knowledge_bases)
    result: ResourceIndex = {}
    for row in rows:
        # Personal connectors may only be referenced by their owner's partners.
        if row.get("connector"):
            continue
        name = str(row.get("name") or "").strip()
        rid = str(row.get("id") or "").strip()
        if not name or not rid:
            continue
        detail = {
            "name": name,
            "ref": str(row.get("ref") or rid),
            "visibility": str(row.get("visibility") or "private"),
        }
        result[rid] = detail
        result.setdefault(detail["ref"], detail)
        # Bare names in saved courses always refer to the caller's own KBs.
        if not row.get("assigned"):
            result.setdefault(name, detail)
    return result


async def _book_index() -> ResourceIndex:
    from deeptutor.book.engine import get_book_engine

    books = await asyncio.to_thread(get_book_engine().list_books)
    result: ResourceIndex = {}
    for book in books:
        book_id = str(getattr(book, "id", "") or "").strip()
        if not book_id:
            continue
        result[book_id] = {
            "title": str(getattr(book, "title", "") or book_id),
            "description": str(getattr(book, "description", "") or ""),
            "status": _as_text(getattr(book, "status", "")),
            "pages": _as_int(getattr(book, "page_count", 0)),
        }
    return result


async def _notebook_index() -> ResourceIndex:
    from deeptutor.services.notebook.service import get_notebook_manager

    rows = await asyncio.to_thread(get_notebook_manager().list_notebooks)
    result: ResourceIndex = {}
    for row in rows:
        notebook_id = str(row.get("id") or "").strip()
        if not notebook_id:
            continue
        result[notebook_id] = {
            "name": str(row.get("name") or notebook_id),
            "description": str(row.get("description") or ""),
            "records": _as_int(row.get("record_count")),
        }
    return result


def _mastery_stage(row: dict[str, Any], objectives_mastered: int) -> str:
    stage = _as_text(row.get("stage") or row.get("current_stage")).strip()
    if stage:
        return stage
    if row.get("complete"):
        return "complete"
    if row.get("open_question") or _as_int(row.get("learning")) or objectives_mastered:
        return "learning"
    return "not_started"


def _weak_points(row: dict[str, Any]) -> list[str]:
    raw_points = row.get("weak_points")
    if not isinstance(raw_points, list):
        return []
    points: list[str] = []
    for item in raw_points:
        if isinstance(item, dict):
            value = item.get("name") or item.get("label") or item.get("id")
        else:
            value = item
        text = str(value or "").strip()
        if text:
            points.append(text)
    return points


async def _mastery_path_index() -> ResourceIndex:
    from deeptutor.learning.service import LearningService

    rows = await asyncio.to_thread(LearningService().list_path_overviews)
    result: ResourceIndex = {}
    for row in rows:
        path_id = str(row.get("path_id") or row.get("book_id") or "").strip()
        if not path_id:
            continue
        # Objectives, not modules: mastery is a per-objective gate, so the fact
        # is "3 of 8 cleared" (see LearningService.list_path_overviews). Naming
        # the field after modules while carrying objective counts would put a
        # number on screen that does not mean what its label says.
        objectives_total = _as_int(row.get("objectives"))
        objectives_mastered = _as_int(row.get("mastered"))
        result[path_id] = {
            "path_id": path_id,
            "name": str(row.get("name") or path_id),
            "objectives_total": objectives_total,
            "objectives_mastered": objectives_mastered,
            "stage": _mastery_stage(row, objectives_mastered),
            "weak_points": _weak_points(row),
            "due_reviews": _as_int(row.get("due_reviews")),
        }
    return result


async def _reading_workspace_index() -> ResourceIndex:
    from deeptutor.reading.catalog_store import ReadingCatalogStore

    catalog = ReadingCatalogStore()
    rows: list[Any] = []
    offset = 0
    while True:
        page = await asyncio.to_thread(catalog.list_workspaces, limit=500, offset=offset)
        rows.extend(page)
        if len(page) < 500:
            break
        offset += len(page)

    result: ResourceIndex = {}
    for row in rows:
        workspace_id = str(getattr(row, "workspace_id", "") or "").strip()
        if not workspace_id:
            continue
        result[workspace_id] = {
            "workspace_id": workspace_id,
            "title": str(getattr(row, "title", "") or workspace_id),
            "materials": len(getattr(row, "tabs", ()) or ()),
        }
    return result


async def _partner_index() -> ResourceIndex:
    from deeptutor.services.partners import get_partner_manager

    rows = await asyncio.to_thread(get_partner_manager().list_partners)
    result: ResourceIndex = {}
    for row in rows:
        partner_id = str(row.get("partner_id") or row.get("id") or "").strip()
        if not partner_id:
            continue
        result[partner_id] = {
            "name": str(row.get("name") or partner_id),
            "description": str(row.get("description") or ""),
            "running": bool(row.get("running")),
        }
    return result


async def _author_course_index() -> ResourceIndex:
    """Courses authors sent the learner that still reach them, with progress (batch 4 §5)."""
    from deeptutor.tasks.courses import assigned_courses

    rows = await asyncio.to_thread(assigned_courses)
    return {
        row["id"]: {
            "title": row["title"],
            "teacher": str((row.get("provenance") or {}).get("name") or ""),
            "done": sum(1 for task in row["tasks"] if task.get("state") == "completed"),
            "total": len(row["tasks"]),
        }
        for row in rows
        if not row.get("unavailable")  # taken down or withdrawn (audit fix B §2)
    }


async def resolve_resource_reference(kind: str, ref_id: str) -> dict[str, Any] | None:
    """Look one reference up in the system that owns that kind.

    Membership of a *course* is the wrong question for "can this be opened?" —
    a mastery path the learner built outside this course is perfectly routable.
    What must be checked is that the id exists at all in the subsystem the link
    points at. Loads only the one index it needs; enumerating all seven walks
    four other subsystems for a single lookup.
    """
    loader = _INDEX_LOADERS.get(kind)
    clean_ref = str(ref_id or "").strip()
    if loader is None or not clean_ref:
        return None
    index = await _safe_index(kind, loader)
    detail = index.get(clean_ref)
    return dict(detail) if isinstance(detail, dict) else None


#: One loader per kind that has a registry to enumerate. Shared by the whole-set
#: aggregate and the single-reference lookup above, so the two can never
#: disagree about what a kind's ids are.
_INDEX_LOADERS: dict[str, Callable[[], Awaitable[ResourceIndex]]] = {
    "knowledge_base": _knowledge_base_index,
    "book": _book_index,
    "notebook": _notebook_index,
    "mastery_path": _mastery_path_index,
    "reading_workspace": _reading_workspace_index,
    "partner": _partner_index,
    "teacher_course": _author_course_index,
}


async def _resource_indexes() -> dict[str, ResourceIndex]:
    from deeptutor.services.courses import COURSE_RESOURCE_KINDS

    loaders = _INDEX_LOADERS
    loaded = await asyncio.gather(*(_safe_index(kind, loader) for kind, loader in loaders.items()))
    indexes = {kind: index for kind, index in zip(loaders, loaded, strict=True)}
    # No partner-group registry exists in the partner subsystem yet. Keep the
    # public kind present and empty so persisted references degrade predictably.
    return {kind: indexes.get(kind, {}) for kind in COURSE_RESOURCE_KINDS}


async def _session_state(course_id: str) -> tuple[dict[str, Any], set[str]]:
    empty = {"active": 0, "archived": 0, "recent": []}
    try:
        from deeptutor.services.session import get_session_store
        from deeptutor.services.session.organization import list_all_sessions_snapshot

        sessions = await list_all_sessions_snapshot(get_session_store())
    except Exception:
        logger.warning("Failed to aggregate sessions for course %s", course_id, exc_info=True)
        return empty, set()

    matched = []
    for session in sessions:
        preferences = session.get("preferences") or {}
        if str(preferences.get("course_id") or "") == course_id:
            matched.append(session)

    matched.sort(key=lambda row: _as_float(row.get("updated_at")), reverse=True)
    archived = sum(bool((row.get("preferences") or {}).get("archived")) for row in matched)
    recent = [
        {
            "session_id": str(row.get("session_id") or row.get("id") or ""),
            "title": str(row.get("title") or ""),
            "updated_at": _as_float(row.get("updated_at")),
        }
        for row in matched[:5]
    ]
    session_ids = {
        str(row.get("session_id") or row.get("id") or "").strip()
        for row in matched
        if str(row.get("session_id") or row.get("id") or "").strip()
    }
    return {"active": len(matched) - archived, "archived": archived, "recent": recent}, session_ids


async def _question_bank_state(session_ids: set[str], course_id: str = "") -> dict[str, Any]:
    empty = {"total": 0, "wrong": 0, "due": 0, "weak_categories": []}
    if not session_ids and not course_id:
        return empty
    from deeptutor.services.session.sqlite_store import course_scope_token

    # Conversations one by one, then the entries the course owns outright
    # (its imports), which have no conversation to be found through.
    scopes: list[dict[str, Any]] = [{"session_id": item} for item in sorted(session_ids)]
    if course_id:
        scopes.append({"session_ids": [course_scope_token(course_id)]})

    try:
        from deeptutor.services.session import get_sqlite_session_store

        store = get_sqlite_session_store()
        total = 0
        wrong = 0
        category_counts: dict[str, int] = {}
        for scope in scopes:
            all_rows = await store.list_notebook_entries(limit=1, **scope)
            total += _as_int(all_rows.get("total"))

            offset = 0
            while True:
                # Open mistakes only: one reviewed to mastered in practice is
                # resolved and no longer a weak spot to send the learner back to.
                wrong_rows = await store.list_notebook_entries(
                    is_correct=False,
                    resolved=False,
                    limit=500,
                    offset=offset,
                    **scope,
                )
                if offset == 0:
                    wrong += _as_int(wrong_rows.get("total"))
                items = wrong_rows.get("items") or []
                for item in items:
                    for category in item.get("categories") or []:
                        name = str(category.get("name") or "").strip()
                        if name:
                            category_counts[name] = category_counts.get(name, 0) + 1
                if len(items) < 500:
                    break
                offset += len(items)
    except Exception:
        logger.warning("Failed to aggregate the course question bank", exc_info=True)
        return empty

    weak_categories = [
        {"name": name, "wrong": count}
        for name, count in sorted(
            category_counts.items(),
            key=lambda item: (-item[1], item[0].casefold()),
        )
    ]
    due = 0
    try:
        # The practice queue's own definition of "due now", scoped to the course.
        from deeptutor.services.practice.storage import PracticeStore

        overview = await asyncio.to_thread(
            PracticeStore(store.db_path).overview,
            "UTC",
            [*sorted(session_ids), *([course_scope_token(course_id)] if course_id else [])],
        )
        due = _as_int(overview.get("due"))
    except Exception:
        logger.warning("Failed to count the course's due practice reviews", exc_info=True)
    return {"total": total, "wrong": wrong, "due": due, "weak_categories": weak_categories}


_WEEK_SECONDS = 7 * 86400


def _load_attached_paths(path_ids: list[str]) -> dict[str, Any]:
    """``path_id -> (progress, confirmed_at)`` for the course's mastery paths.

    ``confirmed_at`` is the newest event that set or changed the objective map
    (``path_outline.OUTLINE_EVENT_TYPES``: created with a confirmed map,
    built, rebuilt, revised or edited). A path with none of those events (a
    learner's copy of an author path, written by the teaching sync, or data
    older than the event log) falls back to when the path was created.
    """
    from deeptutor.learning.path_outline import OUTLINE_EVENT_TYPES
    from deeptutor.learning.storage import LearningStore

    if not path_ids:
        return {}
    store = LearningStore()
    loaded: dict[str, Any] = {}
    for path_id in path_ids:
        try:
            progress = store.load(path_id)
            if progress is None:
                continue
            events = store.list_events_of_types(path_id, OUTLINE_EVENT_TYPES)
            confirmed_at = (
                max(event.created_at for event in events) if events else progress.created_at
            )
            loaded[path_id] = {
                "progress": progress,
                "confirmed_at": float(confirmed_at),
                "session_ids": store.list_session_ids(path_id),
            }
        except Exception:
            logger.warning("Failed to load mastery path %s for the course outline", path_id, exc_info=True)
    return loaded


def _outline_state(loaded: dict[str, Any], path_ids: list[str], now: float) -> list[dict[str, Any]]:
    from deeptutor.learning.path_outline import path_outline
    from deeptutor.learning.review_strategy import scheduler_for_progress

    outlines: list[dict[str, Any]] = []
    for path_id in path_ids:
        entry = loaded.get(path_id)
        if entry is None:
            continue
        try:
            # A read projection, as the mastery router's map reads do: a fresh
            # queue for "now" without persisting hydration or time drift.
            projected = entry["progress"].model_copy(deep=True)
            projected.review_queue = scheduler_for_progress(projected).build_review_queue(
                projected, now=now
            )
            outlines.append(path_outline(projected, confirmed_at=entry["confirmed_at"], now=now))
        except Exception:
            logger.warning("Failed to build the outline of mastery path %s", path_id, exc_info=True)
    return outlines


async def _week_state(
    course_id: str,
    session_ids: set[str],
    loaded: dict[str, Any],
    now: float,
) -> dict[str, Any]:
    """The learner's own last 7 days *in this course*.

    * ``study_minutes`` — chat turns (capped per turn, the measure the author
      report's ``study_minutes_7d`` uses, ``learner_data.study_minutes``) in
      the course's conversations and the conversations of its mastery paths.
    * ``answers`` — practice reviews of the course's question-bank entries
      plus graded answers on its mastery paths. A mastery answer is also
      filed in the question bank as an entry, not a review, so nothing is
      counted twice.
    """
    since = now - _WEEK_SECONDS
    path_sessions = {
        str(session_id)
        for entry in loaded.values()
        for session_id in entry.get("session_ids") or []
        if str(session_id)
    }
    scoped_sessions = sorted(session_ids | path_sessions)
    mastery_answers = sum(
        1
        for entry in loaded.values()
        for attempt in entry["progress"].quiz_attempts
        if not attempt.voided and float(attempt.timestamp or 0.0) >= since
    )
    minutes = 0
    practice_reviews = 0
    try:
        from deeptutor.catalog.learner_data import study_minutes
        from deeptutor.services.session import get_sqlite_session_store
        from deeptutor.services.session.sqlite_store import course_scope_token

        store = get_sqlite_session_store()
        minutes = await asyncio.to_thread(
            study_minutes, store.db_path, since=since, session_ids=scoped_sessions
        )
        from deeptutor.services.practice.storage import PracticeStore

        practice_reviews = await asyncio.to_thread(
            PracticeStore(store.db_path).reviews_since,
            since,
            [*sorted(session_ids), *([course_scope_token(course_id)] if course_id else [])],
        )
    except Exception:
        logger.warning("Failed to aggregate the course's week for %s", course_id, exc_info=True)
    return {
        "scope": "course",
        "since": since,
        "study_minutes": minutes,
        "answers": practice_reviews + mastery_answers,
        "practice_reviews": practice_reviews,
        "mastery_answers": mastery_answers,
    }


def _candidate_label(kind: str, ref_id: str, detail: dict[str, Any]) -> str:
    fields = {
        "knowledge_base": ("name",),
        "book": ("title",),
        "notebook": ("name",),
        "mastery_path": ("name",),
        "reading_workspace": ("title",),
        "partner": ("name",),
        "partner_group": ("name",),
        "teacher_course": ("title",),
    }
    for field in fields.get(kind, ()):
        label = str(detail.get(field) or "").strip()
        if label:
            return label
    return ref_id


async def build_course_resource_candidates() -> dict[str, list[dict[str, str]]]:
    """Enumerate attachable resource references, degrading one kind at a time."""
    from deeptutor.services.courses import COURSE_RESOURCE_KINDS

    indexes = await _resource_indexes()
    candidates: dict[str, list[dict[str, str]]] = {}
    for kind in COURSE_RESOURCE_KINDS:
        pairs = list(indexes[kind].items())
        if kind == "knowledge_base":
            # Keep aliases for saved courses, but offer each KB once by fixed ID.
            pairs = list(
                {str(detail.get("ref") or ref_id): detail for ref_id, detail in pairs}.items()
            )
        rows = [
            {"ref_id": ref_id, "label": _candidate_label(kind, ref_id, detail)}
            for ref_id, detail in pairs
        ]
        rows.sort(key=lambda row: (row["label"].casefold(), row["ref_id"]))
        candidates[kind] = rows
    return candidates


def withdrawn_kb_reasons(course_id: str) -> dict[str, str]:
    """``kb_id -> reason`` for knowledge bases their owner withdrew from this course.

    Rule R1: an owner may make a referenced KB private or delete it at any
    time; the course then shows it as unavailable and says why.
    """
    from deeptutor.knowledge import registry

    return {
        row.kb_id: row.reason
        for row in registry.list_unavailable_references("course", course_id)
    }


def withdrawn_book_reason(ref_id: str) -> str | None:
    """``"made_private"`` when an unreadable course book still exists but its owner
    made it private (rule R1); ``None`` when it is gone or unknown.

    Courses do not register book references, so there is no revocation row:
    an existing private record the course can no longer list is a withdrawal.
    """
    from deeptutor.book import registry as book_registry

    record = book_registry.get_book(book_registry.strip_ref(ref_id))
    return "made_private" if record is not None and record.visibility == "private" else None


def _pinned_ref(resource: Any) -> str:
    from deeptutor.services.courses import _resource_kb_ref

    return _resource_kb_ref(resource)


def _resource_kb_id(resource: Any) -> str:
    from deeptutor.knowledge import registry

    if resource.ref_id.startswith(registry.REF_PREFIX):
        return resource.ref_id[len(registry.REF_PREFIX) :]
    return resource.kb_id


async def build_course_state(course_id: str) -> dict[str, Any]:
    """课程全景快照。前端课程页与 course_study capability 的工具共用这一个真相源。"""
    from deeptutor.services.courses import get_course_service

    course = await asyncio.to_thread(get_course_service().get, course_id)
    indexes, session_result = await asyncio.gather(
        _resource_indexes(),
        _session_state(course_id),
    )
    sessions, session_ids = session_result
    question_bank = await _question_bank_state(session_ids, course_id)

    withdrawn = await asyncio.to_thread(withdrawn_kb_reasons, course_id)
    resources: list[dict[str, Any]] = []
    for resource in course.resources:
        # A legacy name pinned to its original KB is looked up by that KB's id:
        # a deleted original must not resolve to a newer KB with the same name.
        key = _pinned_ref(resource) if resource.kind == "knowledge_base" else resource.ref_id
        detail = indexes.get(resource.kind, {}).get(key)
        row = {
            **resource.to_dict(),
            "available": detail is not None,
            "detail": dict(detail or {}),
        }
        reason = None
        if detail is None and resource.kind == "knowledge_base":
            reason = withdrawn.get(_resource_kb_id(resource))
        elif detail is None and resource.kind == "book":
            reason = await asyncio.to_thread(withdrawn_book_reason, resource.ref_id)
        if reason:
            row["unavailable_reason"] = reason
        resources.append(row)

    mastery_paths = [
        dict(indexes["mastery_path"][resource.ref_id])
        for resource in course.resources
        if resource.kind == "mastery_path" and resource.ref_id in indexes["mastery_path"]
    ]
    reading_workspaces = [
        dict(indexes["reading_workspace"][resource.ref_id])
        for resource in course.resources
        if resource.kind == "reading_workspace" and resource.ref_id in indexes["reading_workspace"]
    ]

    weak_categories = question_bank["weak_categories"]
    syllabus_units = []
    for unit in course.syllabus:
        topics = [topic.casefold() for topic in unit.topics if topic]
        wrong_questions = sum(
            _as_int(category.get("wrong"))
            for category in weak_categories
            if (category_name := str(category.get("name") or "").strip().casefold())
            and any(topic in category_name or category_name in topic for topic in topics)
        )
        syllabus_units.append(
            {
                **unit.to_dict(),
                "wrong_questions": wrong_questions,
            }
        )

    next_unit = next(
        (
            {
                "id": unit.id,
                "title": unit.title,
                "position": unit.position,
            }
            for unit in course.syllabus
            if not unit.covered
        ),
        None,
    )
    syllabus = {
        "total": len(course.syllabus),
        "covered": sum(unit.covered for unit in course.syllabus),
        "next": next_unit,
        "units": syllabus_units,
    }

    state = {
        "course": course.to_dict(),
        "resources": resources,
        "sessions": sessions,
        "mastery": {"paths": mastery_paths},
        "question_bank": question_bank,
        "syllabus": syllabus,
        "reading": {"workspaces": reading_workspaces},
    }
    from deeptutor.learning.next_steps import build_today_list, rank_next_steps

    # The one ranking every surface shows (course page, Course Study).
    state["next_steps"] = rank_next_steps(state)

    # Subject page (2026-12-03): the attached paths' level maps, the week and
    # the full checklist. Each degrades to empty on its own.
    import time

    now = time.time()
    path_ids = [path["path_id"] for path in mastery_paths]
    try:
        loaded = await asyncio.to_thread(_load_attached_paths, path_ids)
    except Exception:
        logger.warning("Failed to load the course's mastery paths", exc_info=True)
        loaded = {}
    state["outline"] = _outline_state(loaded, path_ids, now)
    state["week"] = await _week_state(course_id, session_ids, loaded, now)
    state["today"] = build_today_list(state)
    return state
