"""What the practice page shows beside a question: where it came from, how
each earlier attempt went, when it returns, and how its knowledge point stands.

Everything here is read from data that already exists: the notebook entry,
its review state and review events, the mastery path it is linked to (if any),
and, for questions without a path, the other questions sharing its first tag.
"""

from __future__ import annotations

import json
import logging
import sqlite3
import time

from .scheduler import schedule

logger = logging.getLogger(__name__)

#: How many recent results the knowledge-point evidence strip shows.
EVIDENCE_LIMIT = 4


def review_events(conn: sqlite3.Connection, entry_id: int) -> list[dict]:
    rows = conn.execute(
        "SELECT request_id, rating, answer, reviewed_at, outcome_json, mistake_reason,"
        " mistake_same_as_at FROM practice_review_events "
        "WHERE entry_id=? ORDER BY reviewed_at, request_id",
        (entry_id,),
    ).fetchall()
    events = []
    for row in rows:
        try:
            outcome = json.loads(row["outcome_json"] or "{}")
        except ValueError:
            outcome = {}
        correct = outcome.get("correct")
        if correct is None:
            correct = row["rating"] in {"good", "easy"}
        events.append(
            {
                "kind": "review",
                "at": float(row["reviewed_at"]),
                "rating": row["rating"],
                "correct": bool(correct),
                "self_report": bool(outcome.get("self_report")),
                "answer": row["answer"],
                "request_id": row["request_id"],
                # Why this attempt went wrong, when the task model wrote it.
                "reason": str(row["mistake_reason"] or ""),
                "same_as_at": row["mistake_same_as_at"],
            }
        )
    return events


def timeline(entry: dict, state: dict, events: list[dict]) -> list[dict]:
    """First capture, then every saved review, oldest first."""
    result = str(entry.get("result") or "")
    first: dict = {
        "kind": "captured",
        "at": float(state.get("first_wrong_at") or entry.get("created_at") or 0),
        "rating": None,
        "correct": None if result == "ungraded" else bool(entry.get("is_correct")),
        "self_report": False,
        "answer": str(entry.get("user_answer") or ""),
        "reason": "",
        "same_as_at": None,
    }
    if first["at"] <= 0:
        first["at"] = float(entry.get("created_at") or 0)
    return [first, *events]


def schedule_preview(state: dict, now: float) -> dict:
    """The due date each outcome would set, before the learner commits to one."""
    base = {key: state[key] for key in ("interval_days", "ease", "streak", "lapses", "review_count") if key in state}
    base.setdefault("version", state.get("version", 0))
    return {rating: schedule(dict(base), rating, now)["due_at"] for rating in ("again", "good")}


def tag_mastery(conn: sqlite3.Connection, entry: dict) -> dict | None:
    """Mastery of the question's first tag: the latest results across every
    question carrying it. Without a tag there is no knowledge point to show."""
    categories = entry.get("categories") or []
    if not categories:
        return None
    category = categories[0]
    category_id = category.get("id")
    rows = conn.execute(
        """
        SELECT e.reviewed_at AS at, e.rating, e.outcome_json FROM practice_review_events e
        JOIN notebook_entry_categories c ON c.entry_id = e.entry_id
        WHERE c.category_id = ? ORDER BY e.reviewed_at DESC LIMIT ?
        """,
        (category_id, EVIDENCE_LIMIT),
    ).fetchall()
    attempts = []
    for row in reversed(rows):
        try:
            correct = json.loads(row["outcome_json"] or "{}").get("correct")
        except ValueError:
            correct = None
        if correct is None:
            correct = row["rating"] in {"good", "easy"}
        attempts.append({"at": float(row["at"]), "correct": bool(correct)})
    if not attempts:
        status = "new"
    elif len(attempts) >= 2 and all(item["correct"] for item in attempts[-2:]):
        status = "mastered"
    else:
        status = "learning"
    return {
        "source": "tag",
        "name": str(category.get("name") or ""),
        "status": status,
        "attempts": attempts,
        "correct_count": sum(item["correct"] for item in attempts),
    }


def _learning_store():
    from deeptutor.learning.storage import LearningStore

    return LearningStore()


def knowledge_point_names(links: set[tuple[str, str]]) -> dict[tuple[str, str], str]:
    """Names of the linked knowledge points, reading each mastery path once.

    A path that is gone or unreadable names nothing; the bank row then shows
    its source alone (prototype practice.html: 来源 · 知识点 · 错 N 次).
    """
    names: dict[tuple[str, str], str] = {}
    wanted: dict[str, set[str]] = {}
    for path_id, kp_id in links:
        if path_id and kp_id:
            wanted.setdefault(path_id, set()).add(kp_id)
    if not wanted:
        return names
    store = _learning_store()
    for path_id, kp_ids in wanted.items():
        try:
            progress = store.load(path_id)
        except Exception:
            logger.warning("Mastery path %s could not be read for its point names", path_id, exc_info=True)
            continue
        if progress is None:
            continue
        for module in progress.modules:
            for kp in module.knowledge_points:
                if kp.id in kp_ids:
                    names[(path_id, kp.id)] = kp.name
    return names


def path_mastery(path_id: str, kp_id: str, now: float | None = None) -> dict | None:
    """The linked objective's own gate and recent attempts, plus its place on the path."""
    try:
        from deeptutor.learning import policy
        from deeptutor.learning.review_strategy import scheduler_for_progress
        from deeptutor.learning.storage import LearningStore

        progress = LearningStore().load(path_id)
        if progress is None:
            return None
        moment = time.time() if now is None else now
        projected = progress.model_copy(deep=True)
        projected.review_queue = scheduler_for_progress(projected).build_review_queue(
            projected, now=moment
        )
        report = policy.objective_report(projected, kp_id, now=moment)
        if report is None:
            return None
        ordinal = 0
        for module in sorted(projected.modules, key=lambda m: m.order):
            for kp in module.knowledge_points:
                ordinal += 1
                if kp.id == kp_id:
                    break
            else:
                continue
            break
        attempts = [
            {"at": float(item.get("at") or 0), "correct": bool(item.get("is_correct"))}
            for item in report.get("attempts", [])
            if not item.get("voided")
        ][-EVIDENCE_LIMIT:]
        review = report.get("review") or {}
        return {
            "source": "path",
            "name": str(report.get("name") or ""),
            "status": str(report.get("status") or "new"),
            "attempts": attempts,
            "correct_count": sum(item["correct"] for item in attempts),
            "path_id": path_id,
            "path_name": policy.path_display_name(projected),
            "module_name": str(report.get("module_name") or ""),
            "ordinal": ordinal,
            "review_due_at": review.get("due_at") if isinstance(review, dict) else None,
        }
    except Exception:
        logger.warning("Mastery for %s/%s could not be read", path_id, kp_id, exc_info=True)
        return None


def course_name(course_id: str) -> str:
    if not course_id:
        return ""
    try:
        from deeptutor.services.courses import get_course_service

        return get_course_service().get(course_id).name
    except Exception:
        return ""


def mastered_points(course_id: str = "") -> int:
    """Knowledge points mastered across the learner's mastery paths in the
    current workspace; with a course, only the paths that course references."""
    try:
        from deeptutor.learning.service import LearningService

        overviews = LearningService().list_path_overviews()
        if course_id:
            from deeptutor.services.courses import get_course_service

            course = get_course_service().get(course_id)
            linked = {r.ref_id for r in course.resources if r.kind == "mastery_path"}
            overviews = [row for row in overviews if row["path_id"] in linked]
        return sum(int(row.get("mastered") or 0) for row in overviews)
    except Exception:
        logger.warning("Mastered knowledge points could not be counted", exc_info=True)
        return 0
