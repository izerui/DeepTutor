"""Mastery Path policy — pure decisions over a :class:`LearningProgress`.

No LLM calls, no I/O. This is the engine the chat-loop tutor consults each
turn. It answers three questions:

* **is this objective mastered?** (:func:`is_mastered` — a HARD, per-type gate)
* **what should the learner work on next?** (:func:`next_objective`)
* **what does the whole map look like?** (:func:`map_summary`)

The gate is the heart of mastery-based learning. An objective only counts as
mastered when the evidence clears its threshold, and :func:`next_objective`
keeps returning the same objective until it does — advancement is *computed
from what is mastered*, never tracked by a stage counter. Objective ordering
follows module order then knowledge-point order; an objective the learner has
already proven is skipped (the "test out" / compression path) because the gate
reads proven mastery, not a fixed sequence of stages.
"""

from __future__ import annotations

from dataclasses import dataclass, replace
import time
from typing import Literal

from deeptutor.learning.models import (
    KnowledgePoint,
    KnowledgeType,
    LearningProgress,
    RepetitionState,
    ReviewTask,
)
from deeptutor.learning.pending import PublicPendingQuestion, public_pending_question

# Quantitative gate for objective knowledge types: the learner must reach this
# mastery (recency-weighted accuracy; see ``mastery.compute_mastery``) before
# the objective unlocks. ~0.9 mirrors Alpha School's "90% before you advance".
QUANTITATIVE_GATE: dict[KnowledgeType, float] = {
    KnowledgeType.MEMORY: 0.9,
    KnowledgeType.PROCEDURE: 0.9,
}

# CONCEPT / DESIGN are gated qualitatively — a Feynman-style explanation judged
# by the tutor via ``mastery_assess`` — rather than by string-graded accuracy,
# because there is rarely a single canonical right answer to match against.
QUALITATIVE_TYPES: frozenset[KnowledgeType] = frozenset(
    {KnowledgeType.CONCEPT, KnowledgeType.DESIGN}
)

# Display mastery a qualitative pass maps to, so the map's colours agree with
# the gate even though qualitative mastery is a boolean, not a score. (The
# fail-side display is handled in ``LearningService.record_qualitative``.)
_QUALITATIVE_PASS_DISPLAY = 1.0


def path_display_name(progress: LearningProgress) -> str:
    """What to call this path, everywhere it is named.

    A path's own :attr:`~deeptutor.learning.models.LearningProgress.name` wins.
    Without one the first module's name stands in, and failing that the storage
    id — the behaviour every surface implemented separately before this
    function existed, which is why rebuilding a map used to rename the path
    (``mastery_build`` replaces module one) and why three surfaces could
    disagree about the same path.

    Derivation is the fallback, never the record: a named path keeps its name
    across every rebuild.
    """
    named = str(progress.name or "").strip()
    if named:
        return named
    first_module = progress.modules[0].name.strip() if progress.modules else ""
    return first_module or progress.book_id


def gate_threshold(kp_type: KnowledgeType, progress: LearningProgress | None = None) -> float:
    """The quantitative mastery bar for *kp_type* (qualitative types report
    their pass-display value so callers have a single number to show).

    With *progress*, the path's chosen standard sets the bar (local
    extension, ``learning.pass_standard``); "strict" is the original one.
    """
    if kp_type in QUALITATIVE_TYPES:
        return _QUALITATIVE_PASS_DISPLAY
    if progress is not None:
        from deeptutor.learning.pass_standard import threshold

        return threshold(progress.pass_standard)
    return QUANTITATIVE_GATE.get(kp_type, 0.9)


def is_assessed_mastered(progress: LearningProgress, kp: KnowledgePoint) -> bool:
    """Whether ``kp`` clears its mastery gate.

    * MEMORY / PROCEDURE: recency-weighted accuracy ≥ the type's threshold.
    * CONCEPT / DESIGN: a recorded qualitative pass (``mastery_assess``).
    """
    if not set(kp.required_visual_tasks).issubset(visual_achievements(progress, kp.id)):
        return False
    if kp.type in QUALITATIVE_TYPES:
        return bool(progress.qualitative_mastery.get(kp.id, False))
    # The weighted average lands on a bar as 0.7999…; float noise must not fail it.
    level = progress.mastery_levels.get(kp.id, 0.0)
    return level >= gate_threshold(kp.type, progress) - 1e-9


def visual_achievements(progress: LearningProgress, kp_id: str) -> list[str]:
    """Independent source-verified visual tasks, separate from generic text scores."""
    return sorted(
        {
            event.visual_context["task"]
            for event in progress.learning_evidence
            if event.knowledge_point_id == kp_id
            and event.result == "correct"
            and event.visual_context.get("task")
            and event.visual_context.get("key_status") == "verified"
            and not event.hints_used
        }
    )


def learning_stage(progress: LearningProgress, kp_id: str) -> str:
    attempts = [
        item
        for item in progress.quiz_attempts
        if item.knowledge_point_id == kp_id and not item.voided
    ]
    evidence = [item for item in progress.learning_evidence if item.knowledge_point_id == kp_id]
    if any(item.independent and item.is_correct for item in attempts) or any(
        item.assessment_type == "qualitative" and item.result == "correct" and not item.hints_used
        for item in evidence
    ):
        return "independently_demonstrated"
    if any(not item.independent for item in attempts) or any(item.hints_used for item in evidence):
        return "practiced_with_help"
    if attempts or evidence:
        return "practiced_not_demonstrated"
    explained = progress.explained_objectives.get(kp_id)
    if not explained:
        return "not_yet_covered"
    if (
        explained.get("coverage") == "partial"
        and explained.get("explanation_quote")
        and explained.get("delivery", {}).get("turn_id")
    ):
        return "partially_explained"
    # Keep historical notes, but do not invent proof of published teaching or
    # imply that a summary covered every part of a composite objective.
    return "teaching_record_unverified"


def mastery_source(progress: LearningProgress, kp: KnowledgePoint) -> str:
    """Return ``system`` or ``learner`` provenance for a cleared waypoint."""

    if is_assessed_mastered(progress, kp):
        return "system"
    if kp.id in progress.learner_mastery_overrides:
        return "learner"
    return ""


def is_mastered(progress: LearningProgress, kp: KnowledgePoint) -> bool:
    """Whether the route may advance past ``kp``.

    The deterministic assessed gate remains available through
    :func:`is_assessed_mastered`.  An explicit learner claim may advance the
    route, but every public report exposes that different provenance.
    """

    return bool(mastery_source(progress, kp))


def display_mastery(progress: LearningProgress, kp: KnowledgePoint) -> float:
    """A 0..1 number for the map UI. Qualitatively-mastered points show full;
    otherwise the recency-weighted accuracy stands in."""
    if kp.type in QUALITATIVE_TYPES and progress.qualitative_mastery.get(kp.id):
        return _QUALITATIVE_PASS_DISPLAY
    return float(progress.mastery_levels.get(kp.id, 0.0))


def objective_status(progress: LearningProgress, kp: KnowledgePoint) -> str:
    """``"mastered"`` | ``"learning"`` | ``"new"`` for one knowledge point."""
    if is_mastered(progress, kp):
        return "mastered"
    seen = any(a.knowledge_point_id == kp.id for a in progress.quiz_attempts) or (
        kp.id in progress.qualitative_mastery
    )
    return "learning" if seen else "new"


#: ``QuizAttempt.void_reason`` of answers to an objective an author redefined.
REDEFINED_VOID_REASON = "objective_redefined"


def needs_reassessment(progress: LearningProgress, kp: KnowledgePoint) -> bool:
    """The objective changed under the learner and has not been assessed since.

    Persisted when an author's revision redefines the objective (spec 5.3,
    R11), so it holds whatever the objective's history was — never attempted,
    assessed qualitatively, or with answers voided for other reasons. Only
    :func:`clear_reassessment` (a new assessment) removes it. It is shown next
    to :func:`objective_status`, which keeps its three values.
    """
    return kp.id in progress.reassessment_required


def clear_reassessment(
    progress: LearningProgress, kp_id: str, *, assessed_at: float | None = None
) -> bool:
    """A new assessment of *kp_id* happened at *assessed_at* (default: now).

    Called where an assessment is recorded: a graded answer, a qualitative
    verdict, a linked assessment event. An assessment older than the
    redefinition (a replayed event) does not count. Returns whether the flag
    was cleared.
    """
    flagged_at = progress.reassessment_required.get(kp_id)
    if flagged_at is None:
        return False
    moment = time.time() if assessed_at is None else assessed_at
    if moment < flagged_at:
        return False
    del progress.reassessment_required[kp_id]
    return True


def reviewable_tasks(progress: LearningProgress) -> list[ReviewTask]:
    """Scheduled items for objectives that have cleared the mastery gate.

    Failed attempts can also carry retry schedules, but review mode is limited
    to work the learner has already mastered.
    """
    mastered_ids = {
        kp.id
        for module in progress.modules
        for kp in module.knowledge_points
        if is_mastered(progress, kp)
    }
    return [task for task in progress.review_queue if task.knowledge_point_id in mastered_ids]


def due_reviews(progress: LearningProgress, *, now: float | None = None) -> list[ReviewTask]:
    """Mastered spaced-repetition tasks whose ``due_at`` has passed, highest forgetting
    risk first. Pure read over ``progress.review_queue`` (built by the scheduler)."""
    from deeptutor.learning.scheduler import review_sort_key

    moment = time.time() if now is None else now
    due = [task for task in reviewable_tasks(progress) if task.due_at <= moment]
    due.sort(key=lambda task: review_sort_key(task, now=moment))
    return due


@dataclass(frozen=True)
class NextStep:
    """What the tutor should do next, decided by the gate — not a stage cursor.

    ``action`` is advisory for the model's pedagogy; the binding fact is the
    objective and whether it is mastered. Values:

    * ``answer_pending`` — a posed question awaits the learner's answer.
    * ``review`` — a spaced-repetition item is due.
    * ``probe`` — an untouched objective; test out before teaching.
    * ``teach`` — teach an untouched objective before assessing it, by request.
    * ``practice`` — a quantitative objective below its gate.
    * ``assess`` — a qualitative objective awaiting a Feynman-style check.
    * ``complete`` — every objective mastered, nothing due.
    """

    action: str
    module_id: str = ""
    module_name: str = ""
    knowledge_point_id: str = ""
    knowledge_point_name: str = ""
    knowledge_point_type: str = ""
    status: str = ""
    gate: str = ""
    mastery: float = 0.0
    threshold: float = 0.0
    reason: str = ""
    forgetting_risk: float = 0.0
    pending_prompt: str = ""
    pending_question: PublicPendingQuestion | None = None
    session_id: str = ""

    def to_dict(self) -> dict:
        return {
            "action": self.action,
            "module_id": self.module_id,
            "module_name": self.module_name,
            "knowledge_point_id": self.knowledge_point_id,
            "knowledge_point_name": self.knowledge_point_name,
            "knowledge_point_type": self.knowledge_point_type,
            "status": self.status,
            "gate": self.gate,
            "mastery": round(self.mastery, 3),
            "threshold": round(self.threshold, 3),
            "reason": self.reason,
            "forgetting_risk": round(self.forgetting_risk, 3),
            "pending_prompt": self.pending_prompt,
            "pending_question": (
                self.pending_question.to_dict() if self.pending_question is not None else None
            ),
            "session_id": self.session_id,
        }


def find_knowledge_point(
    progress: LearningProgress, kp_id: str
) -> tuple[KnowledgePoint | None, str, str]:
    """Return ``(kp, module_id, module_name)`` for *kp_id*, or ``(None, "", "")``."""
    for module in progress.modules:
        for kp in module.knowledge_points:
            if kp.id == kp_id:
                return kp, module.id, module.name
    return None, "", ""


def gate_kind(kp: KnowledgePoint) -> str:
    """Which gate ``kp`` has to clear — ``qualitative`` or ``quantitative``.

    Public because the tutor's tools report it too: a quiz attempt on a
    qualitative objective moves ``mastery_levels`` without moving the gate,
    so every surface that shows a mastery number has to be able to say which
    kind of gate that number is being read against.
    """
    return "qualitative" if kp.type in QUALITATIVE_TYPES else "quantitative"


TeachingStrategy = Literal["probe_first", "teach_first"]


def path_teaching_strategy(progress: LearningProgress) -> TeachingStrategy:
    """The path-wide default teaching order (diagnostic ``probe_first`` unless chosen)."""
    profile = progress.learner_profile
    return profile.teaching_strategy if profile is not None else "probe_first"


def objective_strategy_overrides(progress: LearningProgress) -> dict[str, TeachingStrategy]:
    """Per-objective teaching orders for objectives still on the path.

    Local extension (2026-12-03). An override for an objective that was
    removed or rewritten (fresh id) no longer applies and is not reported.
    """
    profile = progress.learner_profile
    if profile is None or not profile.objective_strategies:
        return {}
    current = {kp.id for module in progress.modules for kp in module.knowledge_points}
    return {
        kp_id: strategy
        for kp_id, strategy in profile.objective_strategies.items()
        if kp_id in current
    }


def effective_teaching_strategy(progress: LearningProgress, kp_id: str) -> TeachingStrategy:
    """The teaching order that applies to one objective.

    Local extension (2026-12-03): the objective's own override when one is set
    (and the objective still exists), else the path default.
    """
    profile = progress.learner_profile
    if profile is None:
        return "probe_first"
    override = profile.objective_strategies.get(kp_id) if kp_id else None
    if override is not None and find_knowledge_point(progress, kp_id)[0] is not None:
        return override
    return profile.teaching_strategy


def _objective_step(
    progress: LearningProgress, module_id: str, module_name: str, kp: KnowledgePoint
) -> NextStep:
    """The teach/probe/practice/assess step for one not-yet-mastered objective."""
    status = objective_status(progress, kp)
    gate = gate_kind(kp)
    explained = status == "new" and bool(progress.explained_objectives.get(kp.id))
    if status == "new":
        # Once taught, the next step checks understanding; a session
        # that ended right after the explanation must not loop on it.
        action = (
            "teach"
            if effective_teaching_strategy(progress, kp.id) == "teach_first" and not explained
            else "probe"
        )
    elif gate == "qualitative":
        action = "assess"
    else:
        action = "practice"
    return NextStep(
        action=action,
        module_id=module_id,
        module_name=module_name,
        knowledge_point_id=kp.id,
        knowledge_point_name=kp.name,
        knowledge_point_type=kp.type.value,
        status=status,
        gate=gate,
        mastery=display_mastery(progress, kp),
        threshold=gate_threshold(kp.type, progress),
        reason=(
            (
                "Already explained but not yet assessed — check understanding next."
                if explained
                else "Untouched objective — teach before assessing, as the learner requested."
                if action == "teach"
                else "Untouched objective — probe first to let the learner test out."
            )
            if status == "new"
            else "Objective is below its mastery gate; keep working it until it clears."
        ),
    )


def focused_objective(progress: LearningProgress) -> tuple[KnowledgePoint, str, str] | None:
    """``(kp, module_id, module_name)`` of the objective the learner chose to start.

    Local extension (2026-12-03): ``None`` when no choice is recorded, or when
    the chosen objective is gone from the map or already mastered — a choice
    only steers the route until the objective clears its gate.
    """
    focus = progress.focus_objective
    if focus is None:
        return None
    kp, module_id, module_name = find_knowledge_point(progress, focus.knowledge_point_id)
    if kp is None or is_mastered(progress, kp):
        return None
    return kp, module_id, module_name


def next_objective(
    progress: LearningProgress,
    *,
    now: float | None = None,
    pending_session_id: str = "",
    include_reviews: bool = True,
) -> NextStep:
    """Decide the next thing to work on. Order of precedence:

    1. an outstanding posed question (grade it before moving on);
    2. the objective the learner explicitly chose to start
       (:func:`focused_objective`, local extension) — their own request
       outranks the default order and the review backlog;
    3. a due spaced-repetition review (don't let mastered ground decay);
    4. the first not-yet-mastered objective in module/KP order (the gate IS
       the cursor — mastered objectives are skipped);
    5. otherwise the path is complete.

    ``include_reviews=False`` skips step 3: "which objective is the learner
    on", as opposed to "what should this turn do" (the subject page's
    current level).
    """
    pending = progress.pending_question
    if pending is not None:
        kp, module_id, module_name = find_knowledge_point(progress, pending.knowledge_point_id)
        return NextStep(
            action="answer_pending",
            module_id=module_id or pending.module_id,
            module_name=module_name,
            knowledge_point_id=pending.knowledge_point_id,
            knowledge_point_name=kp.name if kp else "",
            knowledge_point_type=kp.type.value if kp else "",
            status=objective_status(progress, kp) if kp else "learning",
            gate=gate_kind(kp) if kp else "",
            mastery=display_mastery(progress, kp) if kp else 0.0,
            threshold=gate_threshold(kp.type, progress) if kp else 0.0,
            reason="A posed question is awaiting the learner's answer; grade it with mastery_grade.",
            pending_prompt=pending.prompt,
            pending_question=public_pending_question(pending),
            session_id=str(pending_session_id or ""),
        )

    focused = focused_objective(progress)
    if focused is not None:
        kp, module_id, module_name = focused
        step = _objective_step(progress, module_id, module_name, kp)
        return replace(step, reason="The learner chose to start this objective now. " + step.reason)

    deferred_ids = set(progress.deferred_objectives)
    due = (
        [
            task
            for task in due_reviews(progress, now=now)
            if task.knowledge_point_id not in deferred_ids
        ]
        if include_reviews
        else []
    )
    if due:
        kp, module_id, module_name = find_knowledge_point(progress, due[0].knowledge_point_id)
        if kp is not None:
            task = due[0]
            return NextStep(
                action="review",
                module_id=module_id,
                module_name=module_name,
                knowledge_point_id=kp.id,
                knowledge_point_name=kp.name,
                knowledge_point_type=kp.type.value,
                status=objective_status(progress, kp),
                gate=gate_kind(kp),
                mastery=display_mastery(progress, kp),
                threshold=gate_threshold(kp.type, progress),
                reason=(task.reason or "This objective is due for spaced-repetition review."),
                forgetting_risk=task.forgetting_risk,
            )

    deferred_fallback: NextStep | None = None
    for module in sorted(progress.modules, key=lambda m: m.order):
        for kp in module.knowledge_points:
            if is_mastered(progress, kp):
                continue
            step = _objective_step(progress, module.id, module.name, kp)
            if kp.id in deferred_ids:
                if deferred_fallback is None:
                    deferred_fallback = step
                continue
            return step

    if deferred_fallback is not None:
        return deferred_fallback

    return NextStep(action="complete", reason="All objectives are mastered and no reviews are due.")


def map_summary(progress: LearningProgress, *, now: float | None = None) -> dict:
    """A compact, render-ready snapshot of the whole path for the tutor's
    ``mastery_status`` tool and the dashboard."""
    counts = {"mastered": 0, "learning": 0, "new": 0, "total": 0}
    modules_out: list[dict] = []
    for module in sorted(progress.modules, key=lambda m: m.order):
        kps_out: list[dict] = []
        mastered = 0
        for kp in module.knowledge_points:
            status = objective_status(progress, kp)
            counts[status] += 1
            counts["total"] += 1
            if status == "mastered":
                mastered += 1
            kps_out.append(
                {
                    "id": kp.id,
                    "name": kp.name,
                    "type": kp.type.value,
                    "prerequisite_ids": list(kp.prerequisite_ids),
                    "topic_source_ids": list(kp.topic_source_ids),
                    "status": status,
                    "mastery": round(display_mastery(progress, kp), 3),
                    "mastery_source": mastery_source(progress, kp),
                    "override_note": (
                        progress.learner_mastery_overrides[kp.id].note
                        if kp.id in progress.learner_mastery_overrides
                        else ""
                    ),
                    "deferred": kp.id in progress.deferred_objectives,
                    "needs_reassessment": needs_reassessment(progress, kp),
                }
            )
        modules_out.append(
            {
                "id": module.id,
                "name": module.name,
                # What the module is for. Empty on outlines built before the
                # field existed; every reader falls back to the name.
                "objective": module.objective,
                "order": module.order,
                "mastered": mastered,
                "total": len(module.knowledge_points),
                "knowledge_points": kps_out,
            }
        )
    return {
        "name": path_display_name(progress),
        "counts": counts,
        "due_reviews": len(due_reviews(progress, now=now)),
        "complete": counts["total"] > 0 and counts["mastered"] == counts["total"],
        "modules": modules_out,
    }


def weak_objectives(progress: LearningProgress, *, limit: int = 3) -> list[dict]:
    """Not-yet-mastered objectives the learner keeps getting wrong, worst first.

    Counted from graded, non-voided answers whose result is ``incorrect``
    (partial credit is not a miss). Ties go to the most recent miss, then map
    order. A mastered objective is no longer weak, whatever its history.
    """
    order: dict[str, int] = {}
    names: dict[str, str] = {}
    for module in sorted(progress.modules, key=lambda m: m.order):
        for kp in module.knowledge_points:
            if is_mastered(progress, kp):
                continue
            order[kp.id] = len(order)
            names[kp.id] = kp.name
    wrong: dict[str, int] = {}
    last: dict[str, float] = {}
    for attempt in progress.quiz_attempts:
        kp_id = attempt.knowledge_point_id
        if kp_id not in order or attempt.voided:
            continue
        result = attempt.result or ("correct" if attempt.is_correct else "incorrect")
        if result != "incorrect":
            continue
        wrong[kp_id] = wrong.get(kp_id, 0) + 1
        last[kp_id] = max(last.get(kp_id, 0.0), float(attempt.timestamp or 0.0))
    ranked = sorted(wrong, key=lambda kp_id: (-wrong[kp_id], -last[kp_id], order[kp_id]))
    return [
        {"id": kp_id, "name": names[kp_id], "wrong": wrong[kp_id]} for kp_id in ranked[:limit]
    ]


def path_stage(counts: dict) -> str:
    """``complete`` | ``learning`` | ``not_started`` from :func:`map_summary` counts."""
    total = int(counts.get("total") or 0)
    mastered = int(counts.get("mastered") or 0)
    if total and mastered == total:
        return "complete"
    if mastered or int(counts.get("learning") or 0):
        return "learning"
    return "not_started"


def _review_report(
    progress: LearningProgress,
    kp_id: str,
    state: RepetitionState | None,
    due_at: float | None,
    *,
    now: float,
) -> dict | None:
    if state is None:
        return None
    task = next((item for item in progress.review_queue if item.knowledge_point_id == kp_id), None)
    from deeptutor.learning.review_strategy import scheduler_for_progress

    scheduler = scheduler_for_progress(progress)
    recall = scheduler.retrievability(state, now=now)
    risk = (
        task.forgetting_risk
        if task is not None
        else scheduler.forgetting_risk(state, progress, kp_id, now=now)
    )
    reason = (
        task.reason
        if task is not None
        else scheduler.review_reason(state, progress, kp_id, now=now)
    )
    return {
        "due_at": due_at,
        "interval_index": state.interval_index,
        "consecutive_correct": state.consecutive_correct,
        "consecutive_wrong": state.consecutive_wrong,
        "stability": round(state.stability, 3),
        "retrievability": round(recall, 3),
        "desired_retention": state.desired_retention,
        "lapse_count": state.lapse_count,
        "forgetting_risk": round(risk, 3),
        "reason": reason,
        "recent_failure": bool(
            state.consecutive_wrong
            or any(
                record.knowledge_point_id == kp_id and record.status in ("active", "retrying")
                for record in progress.error_records
            )
        ),
    }


def objective_report(
    progress: LearningProgress, kp_id: str, *, now: float | None = None
) -> dict | None:
    """Everything the engine knows about one objective, for review.

    ``map_summary`` stays deliberately thin because the tutor reads it on every
    turn; this is the opposite trade — the whole evidence trail behind a single
    objective, read only when someone opens it. ``None`` when *kp_id* is not on
    the path.
    """
    kp, module_id, module_name = find_knowledge_point(progress, kp_id)
    if kp is None:
        return None

    attempts = [
        {
            "question_id": attempt.question_id,
            "is_correct": attempt.is_correct,
            "independent": attempt.independent,
            "answer": str(attempt.user_answer or ""),
            "error_type": attempt.error_type.value if attempt.error_type else "",
            "at": attempt.timestamp,
            # Kept for the audit trail; a voided answer is not evidence.
            "voided": attempt.voided,
            "void_reason": attempt.void_reason,
        }
        for attempt in progress.quiz_attempts
        if attempt.knowledge_point_id == kp_id
    ]
    state = progress.repetition_states.get(kp_id)
    # Review mode only offers mastered points, so an unmastered point's retry
    # schedule is not reported as a review time.
    due_at = next(
        (task.due_at for task in reviewable_tasks(progress) if task.knowledge_point_id == kp_id),
        None,
    )
    moment = time.time() if now is None else now
    return {
        "id": kp.id,
        "name": kp.name,
        "type": kp.type.value,
        "module_id": module_id,
        "module_name": module_name,
        "status": objective_status(progress, kp),
        "gate": gate_kind(kp),
        "mastered": is_mastered(progress, kp),
        "assessed_mastered": is_assessed_mastered(progress, kp),
        "needs_reassessment": needs_reassessment(progress, kp),
        "mastery_source": mastery_source(progress, kp),
        "override_note": (
            progress.learner_mastery_overrides[kp_id].note
            if kp_id in progress.learner_mastery_overrides
            else ""
        ),
        "mastery": round(display_mastery(progress, kp), 3),
        "threshold": round(gate_threshold(kp.type, progress), 3),
        "attempts": attempts,
        "correct_count": sum(
            1 for attempt in attempts if attempt["is_correct"] and not attempt["voided"]
        ),
        # The learner's own words, kept as the evidence behind a qualitative pass.
        "explanation": progress.feynman_explanations.get(kp_id, ""),
        "explained": progress.explained_objectives.get(kp_id),
        "required_visual_tasks": kp.required_visual_tasks,
        "demonstrated_visual_tasks": visual_achievements(progress, kp_id),
        "review": _review_report(progress, kp_id, state, due_at, now=moment),
        "errors": [
            {
                "id": record.id,
                "error_type": record.error_type.value,
                "status": record.status,
                "self_attribution": record.self_attribution,
                "ai_confirmation": record.ai_confirmation,
                "retries": len(record.retry_history),
                "created_at": record.created_at,
            }
            for record in progress.error_records
            if record.knowledge_point_id == kp_id
        ],
    }


__all__ = [
    "QUANTITATIVE_GATE",
    "QUALITATIVE_TYPES",
    "REDEFINED_VOID_REASON",
    "NextStep",
    "clear_reassessment",
    "gate_kind",
    "gate_threshold",
    "is_assessed_mastered",
    "is_mastered",
    "mastery_source",
    "display_mastery",
    "effective_teaching_strategy",
    "objective_status",
    "objective_strategy_overrides",
    "objective_report",
    "due_reviews",
    "find_knowledge_point",
    "focused_objective",
    "next_objective",
    "map_summary",
    "needs_reassessment",
    "path_display_name",
    "path_stage",
    "path_teaching_strategy",
    "weak_objectives",
]
