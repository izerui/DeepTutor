"""A mastery path as the subject page's outline (local extension, 2026-12-03).

The subject page ("我的科目" → a course) shows the level map of the mastery
path attached to the course: modules as units, objectives as numbered levels,
where the learner is now, and when the rest should be done at their own pace.
Pure reads over a :class:`LearningProgress` — no I/O; the caller supplies the
one fact that lives outside the aggregate (when the outline was agreed).
"""

from __future__ import annotations

import time
from typing import Any

from deeptutor.learning import policy
from deeptutor.learning.models import LearningProgress

#: Events that set or change a path's objective map. The newest one is when
#: the learner last agreed to the outline: created with a confirmed map
#: (``topic.created``), built or rebuilt by the tutor (``path.built``,
#: ``path.modules_replaced``), revised (``path.module_revised``,
#: ``path.modules_revision_committed``) or edited by hand (``topic.map_edited``).
OUTLINE_EVENT_TYPES: tuple[str, ...] = (
    "topic.created",
    "path.built",
    "path.modules_replaced",
    "path.module_revised",
    "path.modules_revision_committed",
    "topic.map_edited",
)

_DAY = 86400.0

#: A pace needs study on at least this many distinct days: one sitting says
#: how fast a learner went that day, not how fast they get through a path.
MIN_ACTIVE_DAYS_FOR_ESTIMATE = 2


def ordered_objectives(progress: LearningProgress) -> list[tuple[Any, Any]]:
    """``(module, kp)`` in route order: modules by ``order``, then objective order."""
    return [
        (module, kp)
        for module in sorted(progress.modules, key=lambda m: m.order)
        for kp in module.knowledge_points
    ]


def current_objective(progress: LearningProgress) -> dict[str, Any] | None:
    """The level the learner is on: what a study session would teach next.

    ``policy.next_objective`` without the review step (a due review is not a
    new level): an outstanding question on an unmastered objective, else the
    objective the learner chose to start, else the first unmastered one in
    route order. ``None`` when every objective is mastered.
    """
    pending = progress.pending_question
    if pending is not None:
        kp, _, _ = policy.find_knowledge_point(progress, pending.knowledge_point_id)
        if kp is None or policy.is_mastered(progress, kp):
            # A review question on mastered ground says nothing about the level.
            progress = progress.model_copy(update={"pending_question": None})
    step = policy.next_objective(progress, include_reviews=False)
    if not step.knowledge_point_id:
        return None
    ordinal = next(
        (
            index
            for index, (_module, kp) in enumerate(ordered_objectives(progress), start=1)
            if kp.id == step.knowledge_point_id
        ),
        0,
    )
    return {
        "kp_id": step.knowledge_point_id,
        "name": step.knowledge_point_name,
        "ordinal": ordinal,
        "module_id": step.module_id,
        "module_name": step.module_name,
        "action": step.action,
    }


def _activity_timestamps(progress: LearningProgress) -> list[float]:
    stamps = [
        float(attempt.timestamp)
        for attempt in progress.quiz_attempts
        if not attempt.voided and attempt.timestamp
    ]
    stamps.extend(float(event.timestamp) for event in progress.learning_evidence if event.timestamp)
    return stamps


def estimated_finish_at(progress: LearningProgress, *, now: float | None = None) -> float | None:
    """When the remaining objectives should be mastered at the learner's own pace.

    pace = objectives mastered *by assessment* / days elapsed since the first
    graded answer (at least the number of distinct days studied), projected
    over the objectives not yet mastered. Learner claims ("I already know
    this") are excluded from the pace — they took no study time — but count
    as done. ``None`` when nothing is left, nothing has been mastered by
    assessment yet, or the learner has studied on fewer than
    :data:`MIN_ACTIVE_DAYS_FOR_ESTIMATE` distinct days.
    """
    moment = time.time() if now is None else now
    points = [kp for _module, kp in ordered_objectives(progress)]
    remaining = sum(1 for kp in points if not policy.is_mastered(progress, kp))
    assessed = sum(1 for kp in points if policy.is_assessed_mastered(progress, kp))
    stamps = _activity_timestamps(progress)
    if not remaining or not assessed or not stamps:
        return None
    active_days = {int(stamp // _DAY) for stamp in stamps}
    if len(active_days) < MIN_ACTIVE_DAYS_FOR_ESTIMATE:
        return None
    elapsed_days = max(float(len(active_days)), (moment - min(stamps)) / _DAY)
    days_per_objective = elapsed_days / assessed
    return moment + remaining * days_per_objective * _DAY


def path_outline(
    progress: LearningProgress,
    *,
    confirmed_at: float | None,
    now: float | None = None,
) -> dict[str, Any]:
    """The level map of one path for the subject page.

    ``progress.review_queue`` should be fresh for *now* (the caller projects
    it the way the mastery router's reads do); ``due_reviews`` counts from it.
    """
    moment = time.time() if now is None else now
    overrides = policy.objective_strategy_overrides(progress)
    modules: list[dict[str, Any]] = []
    ordinal = 0
    mastered_total = 0
    for module in sorted(progress.modules, key=lambda m: m.order):
        points: list[dict[str, Any]] = []
        for kp in module.knowledge_points:
            ordinal += 1
            status = policy.objective_status(progress, kp)
            points.append(
                {
                    "id": kp.id,
                    "name": kp.name,
                    "ordinal": ordinal,
                    "status": status,
                    "needs_reassessment": policy.needs_reassessment(progress, kp),
                    "learner_override": kp.id in progress.learner_mastery_overrides,
                    "deferred": kp.id in progress.deferred_objectives,
                    # The level's teaching order ("学习方式"): its own when
                    # set, else the path default.
                    "teaching_strategy": policy.effective_teaching_strategy(progress, kp.id),
                    "strategy_override": kp.id in overrides,
                }
            )
        mastered = sum(1 for point in points if point["status"] == "mastered")
        mastered_total += mastered
        modules.append(
            {
                "id": module.id,
                "name": module.name,
                "mastered": mastered,
                "total": len(points),
                "knowledge_points": points,
            }
        )
    names = {kp.id: kp.name for _module, kp in ordered_objectives(progress)}
    due = [
        {"kp_id": task.knowledge_point_id, "name": names.get(task.knowledge_point_id, "")}
        for task in policy.due_reviews(progress, now=moment)
    ]
    return {
        "path_id": progress.book_id,
        "name": policy.path_display_name(progress),
        "confirmed_at": confirmed_at,
        "teaching_strategy": policy.path_teaching_strategy(progress),
        # A copy of an author's path: its outline is the author's and cannot
        # be edited here (the teaching order still can).
        "outline_locked": progress.origin is not None,
        "modules": modules,
        "current": current_objective(progress),
        "totals": {"mastered": mastered_total, "total": ordinal},
        "due_reviews": len(due),
        # The due objectives themselves, most at risk first (review order).
        "due": due,
        "estimated_finish_at": estimated_finish_at(progress, now=moment),
    }


__all__ = [
    "MIN_ACTIVE_DAYS_FOR_ESTIMATE",
    "OUTLINE_EVENT_TYPES",
    "current_objective",
    "estimated_finish_at",
    "ordered_objectives",
    "path_outline",
]
