"""What an author may read of a learner's study (spec 2026-10-29 D17, option B).

For the learners of an author's course or Mastery Path:

* progress, scores and mistakes on the Mastery Paths *this author* published
  and assigned (titles and knowledge points are the author's own text), and
* an overall summary of the learner's learning, self-study included: study
  time, how many knowledge points are mastered, quiz and question-bank tallies.

Only numbers, timestamps and author-written names leave the learner's
storage. Conversation text, the learner's own answers, notes, self-study path
titles and AI feedback are never read into a report. Every store is opened
read-only; a learner who never studied has nothing created for them. Reports
cover the learner's default space (where assigned paths live).
"""

from __future__ import annotations

from contextlib import closing
from pathlib import Path
import sqlite3
import time
from typing import Any

from deeptutor.multi_user.accounts import accounts as _accounts
from deeptutor.multi_user.context import get_current_user
from deeptutor.multi_user.models import CurrentUser

#: A single turn longer than this is treated as an idle tab, not study.
_TURN_CAP_SECONDS = 30 * 60
_WEEK_SECONDS = 7 * 86400


def _learner_paths(learner_id: str):
    from deeptutor.multi_user.paths import get_path_service_for_scope, scope_for_user

    return get_path_service_for_scope(scope_for_user(learner_id, is_admin=False))


def _read_only(path: Path) -> sqlite3.Connection | None:
    if not path.is_file():
        return None
    conn = sqlite3.connect(f"{path.resolve().as_uri()}?mode=ro", uri=True, timeout=10)
    conn.row_factory = sqlite3.Row
    return conn


def _snapshots(learner_id: str) -> list[tuple[Any, Any]]:
    """(progress, topic) of the learner's active paths, without creating a store."""
    from deeptutor.learning.migration import mastery_v2_root
    from deeptutor.learning.storage import LearningStore

    learning_root = _learner_paths(learner_id).get_workspace_dir() / "learning"
    root = mastery_v2_root(learning_root)
    if not (root / LearningStore._DB_FILENAME).is_file():
        return []
    return [(progress, topic) for progress, topic, _count, _ in LearningStore(root).list_topic_snapshots()]


def _path_numbers(progress) -> dict[str, Any]:
    from deeptutor.learning.policy import display_mastery, is_mastered

    points = [kp for module in progress.modules for kp in module.knowledge_points]
    attempts = [a for a in progress.quiz_attempts if not getattr(a, "voided", False)]
    tally = {"correct": 0, "partial": 0, "incorrect": 0}
    for attempt in attempts:
        result = str(getattr(attempt, "result", "") or ("correct" if attempt.is_correct else "incorrect"))
        if result in tally:
            tally[result] += 1
    timestamps = [float(a.timestamp) for a in attempts if getattr(a, "timestamp", None)]
    return {
        "kp_total": len(points),
        "kp_mastered": sum(1 for kp in points if is_mastered(progress, kp)),
        "average_mastery": round(
            sum(display_mastery(progress, kp) for kp in points) / len(points), 3
        ) if points else 0.0,
        "attempts": tally,
        "last_activity": max(timestamps) if timestamps else None,
        "_points": points,
    }


def _question_bank(learner_id: str) -> dict[str, Any]:
    db = _learner_paths(learner_id).get_chat_history_db()
    conn = _read_only(db)
    tally = {"total": 0, "correct": 0, "partial": 0, "incorrect": 0}
    study = {"study_minutes_total": 0, "study_minutes_7d": 0}
    if conn is None:
        return {"question_bank": tally, **study}
    with closing(conn):
        try:
            for row in conn.execute("SELECT result, COUNT(*) AS n FROM notebook_entries GROUP BY result"):
                tally["total"] += row["n"]
                if row["result"] in tally:
                    tally[row["result"]] += row["n"]
        except sqlite3.Error:
            pass
        try:
            week_ago = time.time() - _WEEK_SECONDS
            row = conn.execute(
                "SELECT "
                "COALESCE(SUM(MIN(finished_at - created_at, ?)), 0) AS total, "
                "COALESCE(SUM(CASE WHEN created_at >= ? THEN MIN(finished_at - created_at, ?) END), 0) AS week "
                "FROM turns WHERE finished_at IS NOT NULL AND finished_at > created_at",
                (_TURN_CAP_SECONDS, week_ago, _TURN_CAP_SECONDS),
            ).fetchone()
            study = {
                "study_minutes_total": int(row["total"] // 60),
                "study_minutes_7d": int(row["week"] // 60),
            }
        except sqlite3.Error:
            pass
    return {"question_bank": tally, **study}


TREND_WEEKS = 8
PERIODS = (7, 30)


def _turn_spans(learner_id: str, since: float) -> list[tuple[float, float]]:
    """(started, seconds) of the learner's chat turns since *since*; times only."""
    conn = _read_only(_learner_paths(learner_id).get_chat_history_db())
    if conn is None:
        return []
    with closing(conn):
        try:
            return [
                (float(r[0]), min(float(r[1]) - float(r[0]), _TURN_CAP_SECONDS))
                for r in conn.execute(
                    "SELECT created_at, finished_at FROM turns "
                    "WHERE finished_at IS NOT NULL AND finished_at > created_at AND created_at >= ?",
                    (since,),
                )
            ]
        except sqlite3.Error:
            return []


def study_minutes(db_path: Path, *, since: float, session_ids: list[str] | None = None) -> int:
    """Minutes of chat turns started at or after *since*, each capped like the reports.

    The same measure the author report's ``study_minutes_7d`` uses (finished
    turns, one turn at most :data:`_TURN_CAP_SECONDS`), for any chat history
    database and optionally only the given conversations. Opened read-only;
    a missing database is zero minutes.
    """
    if session_ids is not None and not session_ids:
        return 0
    conn = _read_only(db_path)
    if conn is None:
        return 0
    scope = ""
    params: list[Any] = [_TURN_CAP_SECONDS, since]
    if session_ids is not None:
        scope = f" AND session_id IN ({','.join('?' for _ in session_ids)})"
        params.extend(session_ids)
    with closing(conn):
        try:
            row = conn.execute(
                "SELECT COALESCE(SUM(MIN(finished_at - created_at, ?)), 0) AS seconds FROM turns "
                "WHERE finished_at IS NOT NULL AND finished_at > created_at AND created_at >= ?"
                + scope,  # nosec B608 - placeholders only; values bound
                params,
            ).fetchone()
        except sqlite3.Error:
            return 0
    return int(float(row["seconds"] or 0) // 60)


def _activity(learner_id: str, snapshots, *, days: int | None) -> dict[str, Any]:
    """Study minutes and answers in the period, and the last 8 weeks week by week (batch 3 §6.3)."""
    now = time.time()
    trend_start = now - TREND_WEEKS * _WEEK_SECONDS
    since = now - days * 86400 if days else 0.0
    spans = _turn_spans(learner_id, min(since, trend_start) if days else 0.0)
    answers = [
        float(a.timestamp) for progress, _ in snapshots for a in progress.quiz_attempts
        if not getattr(a, "voided", False) and getattr(a, "timestamp", None)
    ]
    weeks = [{"minutes": 0, "answers": 0} for _ in range(TREND_WEEKS)]
    for start, seconds in spans:
        if start >= trend_start:
            weeks[min(TREND_WEEKS - 1, int((start - trend_start) // _WEEK_SECONDS))]["minutes"] += seconds / 60
    for stamp in answers:
        if stamp >= trend_start:
            weeks[min(TREND_WEEKS - 1, int((stamp - trend_start) // _WEEK_SECONDS))]["answers"] += 1
    return {
        "period_days": days,
        "period_minutes": int(sum(sec for start, sec in spans if start >= since) // 60),
        "period_answers": sum(1 for stamp in answers if stamp >= since),
        "trend": [{"minutes": int(w["minutes"]), "answers": w["answers"]} for w in weeks],
    }


def _point_stats(progress, kp) -> dict[str, Any]:
    """How a learner has fared on one knowledge point (batch 3 §6.2): times and counts only."""
    from deeptutor.learning.policy import is_mastered

    tried = [
        a for a in progress.quiz_attempts
        if a.knowledge_point_id == kp.id and not getattr(a, "voided", False)
    ]
    stamps = [float(a.timestamp) for a in tried if getattr(a, "timestamp", None)]
    wrong = sum(
        1 for a in tried
        if str(getattr(a, "result", "") or ("correct" if a.is_correct else "incorrect")) == "incorrect"
    )
    first = min(stamps) if stamps else None
    return {
        "answers": len(tried),
        "wrong": wrong,
        "first_answered_at": first,
        "last_answered_at": max(stamps) if stamps else None,
        "stuck_days": int((time.time() - first) // 86400) if first and not is_mastered(progress, kp) else None,
    }


class LearnerData:
    """Reads, for an author, numbers about learners: never their text."""

    def __init__(self, actor: CurrentUser | None = None) -> None:
        self.actor = actor or get_current_user()
        #: Whose content the numbers are about: the actor, or the author an
        #: administrator reads the report of (spec 2026-11-05 §2).
        self.author_id = self.actor.id

    def _my_practice_results(self, learner_ids: list[str]) -> dict[str, list[dict[str, Any]]]:
        """D17: each learner's results on the author's practice sets (scores only)."""
        from deeptutor.practice_sets import store as practice_store

        if not learner_ids:
            return {}
        marks = ",".join("?" for _ in learner_ids)
        with practice_store.read() as conn:
            if conn is None:
                return {}
            rows = conn.execute(
                f"SELECT p.id, p.title, s.student_id, s.score, s.max_score, s.submitted_at "
                f"FROM practice_submissions s JOIN practice_sets p ON p.id = s.set_id "
                f"WHERE p.owner_user_id = ? AND s.student_id IN ({marks}) "
                f"ORDER BY s.submitted_at",
                (self.author_id, *learner_ids),
            ).fetchall()
        grouped: dict[tuple[str, str], list] = {}
        for row in rows:
            grouped.setdefault((row["student_id"], row["id"]), []).append(row)
        results: dict[str, list[dict[str, Any]]] = {}
        from deeptutor.practice_sets.service import best_submission

        for (learner_id, set_id), mine in grouped.items():
            first = mine[0]
            best = best_submission(mine)
            results.setdefault(learner_id, []).append({
                "set_id": set_id,
                "title": first["title"],
                "attempts": len(mine),
                "first_score": first["score"],
                "max_score": first["max_score"],
                # Each score with its own version's maximum (versions may differ).
                "best_score": best["score"],
                "best_max_score": best["max_score"],
                "last_submitted_at": mine[-1]["submitted_at"],
            })
        return results

    def _my_template_ids(self) -> dict[str, str]:
        from deeptutor.teaching.store import TeachingStore

        return {
            template.id: template.title
            for template in TeachingStore().list_templates(owner_user_id=self.author_id)
        }

    def _learner_report(
        self, learner_id: str, my_templates: dict[str, str], *, detail: bool, days: int | None = None,
    ) -> dict[str, Any]:
        snapshots = _snapshots(learner_id)
        author_paths: list[dict[str, Any]] = []
        overall = {"path_count": len(snapshots), "self_study_path_count": 0, "kp_total": 0, "kp_mastered": 0,
                   "attempts": {"correct": 0, "partial": 0, "incorrect": 0}, "last_activity": None}
        for progress, _topic in snapshots:
            numbers = _path_numbers(progress)
            points = numbers.pop("_points")
            overall["kp_total"] += numbers["kp_total"]
            overall["kp_mastered"] += numbers["kp_mastered"]
            for key, value in numbers["attempts"].items():
                overall["attempts"][key] += value
            if numbers["last_activity"] and (
                overall["last_activity"] is None or numbers["last_activity"] > overall["last_activity"]
            ):
                overall["last_activity"] = numbers["last_activity"]
            origin = getattr(progress, "origin", None)
            if origin is None:
                overall["self_study_path_count"] += 1
                continue
            if origin.template_id not in my_templates:
                continue
            entry = {
                "template_id": origin.template_id,
                "title": my_templates[origin.template_id],
                "revision": origin.revision,
                **numbers,
            }
            if detail:
                from deeptutor.learning.policy import display_mastery, is_mastered

                entry["knowledge_points"] = [
                    {"id": kp.id, "name": kp.name, "mastery": round(display_mastery(progress, kp), 3),
                     "mastered": is_mastered(progress, kp), **_point_stats(progress, kp)}
                    for kp in points
                ]
            author_paths.append(entry)
        overall.update(_question_bank(learner_id))
        overall.update(_activity(learner_id, snapshots, days=days))
        return {"teacher_paths": author_paths, "overall": overall}


__all__ = ["LearnerData", "PERIODS", "study_minutes"]
