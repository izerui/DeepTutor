"""How far the learner is through one objective, as steps (local extension, 2026-12-03).

The subject page shows the current level as a short list: worked examples,
the explanation, checkpoints after mistakes, and the gate check. The engine
has no "step" record — a tutor teaches an objective by posing questions
(``mastery_quiz``), explaining (``mastery_note_explained``), diagnosing wrong
answers (``mastery_diagnose``) and assessing (``mastery_grade`` /
``mastery_assess``). Every step here is *derived from those records*; a step
kind with no record behind it is left out rather than invented.

Derivation
==========

* **explanation** — the ``objective.explained`` events of the objective: one
  event per explanation part the tutor actually delivered and recorded
  (``parts``). ``active`` while nothing has been answered since the last part
  (the learner is still being taught), ``done`` once they answered after it.
  Without any recorded part it appears only when the objective's teaching
  order is ``teach_first`` (its own order, else the path's) and it is
  untouched (the next thing the path does is teach it, ``active``); a
  ``probe_first`` objective tries questions first and shows none.
* **example** — answers that were worked *before* the first explanation (the
  learner tried it first, the "先例题后讲解" order) or with help in front of
  them (``QuizAttempt.independent`` false: assisted cards, visible hints),
  which by design do not count toward the gate. On a CONCEPT / DESIGN
  objective every quiz card is practice (its gate is an explanation), so all
  of its quiz answers are examples. ``done`` when right, ``warn`` otherwise,
  with the tutor's diagnosis of the mistake when one was recorded.
* **checkpoint** — one per mistake made in the check phase (an independent
  answer after the explanation): the error record the engine opened for it,
  its diagnosis, and the follow-up answers since. ``done`` once the record
  graduated (answered right again, or the objective cleared its gate),
  ``active`` for the newest open one, ``warn`` for older open ones.
* **check** — the mastery gate itself. Quantitative objectives (MEMORY /
  PROCEDURE): the recency-weighted score of ``mastery.compute_mastery`` over
  independent answers must reach the path's pass standard; ``needed`` is the
  length of the run of right answers that clears it from the learner's actual
  history (simulated with the same function), ``correct_streak`` how much of
  that run they already have. Qualitative objectives: a passed explanation
  (``mastery_assess``). ``done`` when mastered.

Answers and explanations before the last ``path.reset`` or an author's
redefinition of the objective belong to an earlier attempt at the level and
are not shown (redefined answers are voided anyway).
"""

from __future__ import annotations

from typing import Any

from deeptutor.learning import policy
from deeptutor.learning.mastery import compute_mastery
from deeptutor.learning.models import LearningProgress, MasteryEvent, MasteryInteraction

#: Events :func:`objective_steps` reads; callers load exactly these.
STEP_EVENT_TYPES: tuple[str, ...] = ("objective.explained", "path.reset")

#: Beyond this many further right answers the gate is not reachable by a run
#: of right answers alone (it never happens with the shipped standards).
_MAX_SIMULATED_ANSWERS = 10

_TITLE_LIMIT = 160


def _short(text: Any, limit: int = _TITLE_LIMIT) -> str:
    value = " ".join(str(text or "").split())
    return value if len(value) <= limit else value[: limit - 1] + "…"


def _prompts(interactions: list[MasteryInteraction]) -> dict[str, str]:
    """question_id → learner-visible prompt, group leaves included (no answer keys)."""
    from deeptutor.learning.pending import public_pending_question

    prompts: dict[str, str] = {}
    for interaction in interactions:
        public = public_pending_question(interaction.question)
        prompts.setdefault(interaction.interaction_id, public.prompt)
        prompts.setdefault(public.question_id, public.prompt)
        for leaf in public.questions:
            prompts.setdefault(leaf.question_id, leaf.prompt)
    return prompts


def _result(attempt: Any) -> str:
    return str(attempt.result or ("correct" if attempt.is_correct else "incorrect"))


def gate_progress(progress: LearningProgress, kp: Any) -> dict[str, Any]:
    """Where the learner stands against the objective's mastery gate."""
    missing_visual = sorted(
        set(kp.required_visual_tasks) - set(policy.visual_achievements(progress, kp.id))
    )
    if policy.gate_kind(kp) == "qualitative":
        assessments = [
            event
            for event in progress.learning_evidence
            if event.knowledge_point_id == kp.id and event.assessment_type == "qualitative"
        ]
        return {
            "kind": "explanation",
            "passed": bool(progress.qualitative_mastery.get(kp.id)),
            "assessments": len(assessments),
            "correct_streak": None,
            "needed": None,
            "remaining": None,
            "missing_visual_tasks": missing_visual,
        }
    # Exactly the evidence ``LearningService.calculate_mastery`` scores.
    correctness: list[bool | float] = [
        0.5 if attempt.result == "partial" else attempt.is_correct
        for attempt in progress.quiz_attempts
        if attempt.knowledge_point_id == kp.id and not attempt.voided and attempt.independent
    ]
    streak = 0
    for value in reversed(correctness):
        if value is True:
            streak += 1
        else:
            break
    threshold = policy.gate_threshold(kp.type, progress)
    run = 0
    simulated = list(correctness)
    while compute_mastery(simulated) < threshold - 1e-9 and run < _MAX_SIMULATED_ANSWERS:
        simulated.append(True)
        run += 1
    # The weighted score lands on a bar as 0.7999…; float noise must not miss it.
    remaining = run if compute_mastery(simulated) >= threshold - 1e-9 else None
    return {
        "kind": "consecutive_correct",
        "passed": policy.is_assessed_mastered(progress, kp),
        "mastery": round(float(progress.mastery_levels.get(kp.id, 0.0)), 3),
        "threshold": round(threshold, 3),
        "correct_streak": streak,
        "needed": None if remaining is None else streak + remaining,
        "remaining": remaining,
        "missing_visual_tasks": missing_visual,
    }


def objective_steps(
    progress: LearningProgress,
    kp_id: str,
    *,
    interactions: list[MasteryInteraction],
    events: list[MasteryEvent],
    active_interaction: MasteryInteraction | None = None,
) -> dict[str, Any] | None:
    """Ordered steps of one objective (see the module docstring); ``None`` if absent."""
    kp, module_id, module_name = policy.find_knowledge_point(progress, kp_id)
    if kp is None:
        return None
    qualitative = policy.gate_kind(kp) == "qualitative"
    boundary = max(
        [
            event.created_at
            for event in events
            if event.event_type == "path.reset"
        ]
        + [progress.kp_redefined_at.get(kp_id, 0.0)]
    )

    explanations = [
        event
        for event in events
        if event.event_type == "objective.explained"
        and str(event.payload.get("knowledge_point_id") or "") == kp_id
        and event.created_at >= boundary
    ]
    explained_note = progress.explained_objectives.get(kp_id) or {}
    explanation_parts = [
        {"at": event.created_at, "summary": str(event.payload.get("summary") or "")}
        for event in explanations
    ]
    if not explanation_parts and explained_note.get("timestamp"):
        # A note recorded without its event (older paths): one part.
        explanation_parts = [
            {
                "at": float(explained_note["timestamp"]),
                "summary": str(explained_note.get("summary") or ""),
            }
        ]
    first_explained_at = explanation_parts[0]["at"] if explanation_parts else None
    last_explained_at = explanation_parts[-1]["at"] if explanation_parts else None

    attempts = sorted(
        (
            attempt
            for attempt in progress.quiz_attempts
            if attempt.knowledge_point_id == kp_id
            and not attempt.voided
            and float(attempt.timestamp or 0.0) >= boundary
        ),
        key=lambda attempt: attempt.timestamp,
    )
    prompts = _prompts(interactions)
    records = {
        record.question_id: record
        for record in progress.error_records
        if record.knowledge_point_id == kp_id
    }

    def is_example(attempt: Any) -> bool:
        return (
            qualitative
            or not attempt.independent
            or (first_explained_at is not None and attempt.timestamp < first_explained_at)
        )

    steps: list[dict[str, Any]] = []
    example_index = 0
    for attempt in attempts:
        if not is_example(attempt):
            continue
        example_index += 1
        result = _result(attempt)
        record = records.get(attempt.question_id)
        diagnosis = ""
        if result != "correct" and record is not None:
            diagnosis = record.ai_confirmation or record.self_attribution
        steps.append(
            {
                "kind": "example",
                "index": example_index,
                "title": _short(prompts.get(attempt.question_id, "")),
                "status": "done" if result == "correct" else "warn",
                "detail": _short(diagnosis, 300),
                "question_id": attempt.question_id,
                "result": result,
                "assisted": not attempt.independent,
                "error_type": attempt.error_type.value if attempt.error_type else "",
                "at": attempt.timestamp,
            }
        )

    mastered = policy.is_mastered(progress, kp)
    status = policy.objective_status(progress, kp)
    # Local extension (2026-12-03): the objective's own teaching order wins.
    strategy = policy.effective_teaching_strategy(progress, kp_id)
    explanation_active = False
    if explanation_parts:
        answered_since = any(attempt.timestamp > last_explained_at for attempt in attempts) or any(
            event.knowledge_point_id == kp_id
            and event.assessment_type == "qualitative"
            and event.timestamp > last_explained_at
            for event in progress.learning_evidence
        )
        explanation_active = not answered_since and not mastered
        latest = explanation_parts[-1]["summary"]
        steps.append(
            {
                "kind": "explanation",
                "title": _short(latest),
                "status": "active" if explanation_active else "done",
                "detail": _short(latest, 600),
                "parts": len(explanation_parts),
                "at": last_explained_at,
            }
        )
    elif strategy == "teach_first" and status == "new" and not mastered:
        explanation_active = True
        steps.append(
            {
                "kind": "explanation",
                "title": "",
                "status": "active",
                "detail": "",
                "parts": 0,
                "at": None,
            }
        )

    check_attempts = [attempt for attempt in attempts if not is_example(attempt)]
    checkpoints: list[dict[str, Any]] = []
    for attempt in check_attempts:
        if _result(attempt) != "incorrect":
            continue
        record = records.get(attempt.question_id)
        if record is None or any(item["error_id"] == record.id for item in checkpoints):
            continue
        follow_up = [item for item in check_attempts if item.timestamp > attempt.timestamp]
        checkpoints.append(
            {
                "kind": "checkpoint",
                "title": _short(record.ai_confirmation or record.self_attribution),
                "status": "done" if record.status == "graduated" else "warn",
                "detail": _short(prompts.get(record.question_id, ""), 300),
                "error_id": record.id,
                "error_type": record.error_type.value,
                "question_id": record.question_id,
                "follow_up": len(follow_up),
                "follow_up_correct": sum(1 for item in follow_up if _result(item) == "correct"),
                "at": attempt.timestamp,
            }
        )
    open_checkpoints = [item for item in checkpoints if item["status"] != "done"]
    if open_checkpoints and not explanation_active and not mastered:
        open_checkpoints[-1]["status"] = "active"
    steps.extend(checkpoints)

    gate = gate_progress(progress, kp)
    checkpoint_active = any(item["status"] == "active" for item in checkpoints)
    if mastered:
        check_status = "done"
    elif explanation_active or checkpoint_active:
        check_status = "waiting"
    else:
        check_status = "active"
    steps.append(
        {
            "kind": "check",
            "title": "",
            "status": check_status,
            "detail": "",
            "attempts": len(check_attempts),
            "correct": sum(1 for attempt in check_attempts if _result(attempt) == "correct"),
            "correct_streak": gate["correct_streak"],
            "needed": gate["needed"],
            "remaining": gate["remaining"],
            "mastery_source": policy.mastery_source(progress, kp),
        }
    )

    pending: dict[str, Any] | None = None
    if active_interaction is not None:
        from deeptutor.learning.pending import public_pending_question

        public = public_pending_question(active_interaction.question)
        leaves = [
            leaf
            for leaf in active_interaction.question.questions
            if leaf.knowledge_point_id == kp_id
        ]
        if active_interaction.question.knowledge_point_id == kp_id or leaves:
            pending = {
                "question_id": public.question_id,
                "prompt": public.prompt,
                "status": active_interaction.status.value,
            }

    ordinal = next(
        (
            index
            for index, point in enumerate(
                (p for module in sorted(progress.modules, key=lambda m: m.order) for p in module.knowledge_points),
                start=1,
            )
            if point.id == kp_id
        ),
        0,
    )
    return {
        "path_id": progress.book_id,
        "kp_id": kp_id,
        "name": kp.name,
        "module_id": module_id,
        "module_name": module_name,
        "ordinal": ordinal,
        "status": status,
        "gate_kind": policy.gate_kind(kp),
        "teaching_strategy": strategy,
        "strategy_override": kp_id in policy.objective_strategy_overrides(progress),
        "steps": steps,
        "gate": gate,
        "correct_streak": gate["correct_streak"],
        "needed": gate["needed"],
        "pending": pending,
    }


__all__ = ["STEP_EVENT_TYPES", "gate_progress", "objective_steps"]
