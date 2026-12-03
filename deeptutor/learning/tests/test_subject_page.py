"""The subject page's reads and learner actions over a mastery path (2026-12-03).

Weak points and stage on the path overview, the outline (levels, current
level, pace), "start this level", "待重新评估", and the current level's steps
derived from recorded answers, explanations and mistakes.
"""

from __future__ import annotations

import time

import pytest

from deeptutor.learning import policy
from deeptutor.learning.models import (
    KnowledgePoint,
    KnowledgeType,
    LearnerMasteryOverride,
    LearnerProfile,
    LearningModule,
    LearningProgress,
    QuizAttempt,
)
from deeptutor.learning.objective_steps import STEP_EVENT_TYPES, gate_progress, objective_steps
from deeptutor.learning.path_outline import current_objective, estimated_finish_at, path_outline
from deeptutor.learning.scheduler import SpacedRepetitionScheduler
from deeptutor.learning.service import LearningService, MasteryInteractionError
from deeptutor.learning.storage import LearningStore

DAY = 86400.0


def _progress(path_id: str = "p1") -> LearningProgress:
    def kp(kp_id: str, module_id: str, kind=KnowledgeType.PROCEDURE) -> KnowledgePoint:
        return KnowledgePoint(id=kp_id, name=kp_id.upper(), type=kind, module_id=module_id)

    progress = LearningProgress(book_id=path_id, name="Calculus")
    progress.modules = [
        LearningModule(id="m1", name="Limits", order=0, knowledge_points=[kp("a", "m1"), kp("b", "m1")]),
        LearningModule(id="m2", name="Derivatives", order=1, knowledge_points=[kp("c", "m2"), kp("d", "m2")]),
    ]
    for module in progress.modules:
        for point in module.knowledge_points:
            progress.knowledge_types[point.id] = point.type
    return progress


def _attempt(kp_id: str, correct: bool, at: float, question_id: str = "", **extra) -> QuizAttempt:
    return QuizAttempt(
        question_id=question_id or f"q-{kp_id}-{at}",
        knowledge_point_id=kp_id,
        module_id="m1",
        is_correct=correct,
        timestamp=at,
        **{"result": "correct" if correct else "incorrect", **extra},
    )


def _answer(service: LearningService, progress, kp_id: str, correct: bool, question_id: str) -> None:
    service._apply_grade(
        progress,
        question_id=question_id,
        knowledge_point_id=kp_id,
        module_id="m1",
        user_answer="right" if correct else "wrong",
        expected_answer="right",
        question_type="short",
        scheduler=SpacedRepetitionScheduler(),
    )


# ── overview: weak points and stage (bug fix) ──────────────────────────────


def test_path_overview_reports_weak_points_and_stage(tmp_path):
    store = LearningStore(root=tmp_path)
    progress = _progress()
    now = time.time()
    progress.quiz_attempts = [
        _attempt("b", False, now - 30),
        _attempt("b", False, now - 20),
        _attempt("c", False, now - 10),
        _attempt("a", False, now - 5),
        _attempt("a", True, now - 4, result="partial"),
    ]
    progress.mastery_levels["d"] = 1.0  # mastered: never weak, whatever happened
    progress.quiz_attempts.append(_attempt("d", False, now - 1))
    store.save(progress)

    [overview] = LearningService(store).list_path_overviews()

    assert overview["stage"] == "learning"
    assert overview["weak_points"] == [
        {"id": "b", "name": "B", "wrong": 2},
        {"id": "a", "name": "A", "wrong": 1},
        {"id": "c", "name": "C", "wrong": 1},
    ]
    # Existing fields are untouched.
    assert overview["objectives"] == 4 and overview["mastered"] == 1


def test_path_stage_vocabulary_matches_the_course_page():
    assert policy.path_stage({"total": 2, "mastered": 2, "learning": 0}) == "complete"
    assert policy.path_stage({"total": 2, "mastered": 0, "learning": 1}) == "learning"
    assert policy.path_stage({"total": 2, "mastered": 0, "learning": 0}) == "not_started"


# ── outline ────────────────────────────────────────────────────────────────


def test_outline_numbers_levels_across_the_path_and_names_the_current_one():
    progress = _progress()
    progress.mastery_levels["a"] = 1.0
    progress.learner_mastery_overrides["b"] = LearnerMasteryOverride(knowledge_point_id="b")
    progress.quiz_attempts = [_attempt("c", False, time.time())]
    progress.reassessment_required["a"] = time.time()

    outline = path_outline(progress, confirmed_at=123.0)

    points = [kp for module in outline["modules"] for kp in module["knowledge_points"]]
    assert [(kp["id"], kp["ordinal"], kp["status"]) for kp in points] == [
        ("a", 1, "mastered"),
        ("b", 2, "mastered"),
        ("c", 3, "learning"),
        ("d", 4, "new"),
    ]
    assert points[0]["needs_reassessment"] is True
    assert points[1]["learner_override"] is True
    assert [(m["name"], m["mastered"], m["total"]) for m in outline["modules"]] == [
        ("Limits", 2, 2),
        ("Derivatives", 0, 2),
    ]
    assert outline["confirmed_at"] == 123.0
    assert outline["totals"] == {"mastered": 2, "total": 4}
    assert outline["current"]["kp_id"] == "c"
    assert outline["current"]["ordinal"] == 3
    assert outline["current"]["module_name"] == "Derivatives"


def test_current_level_ignores_due_reviews_and_complete_paths_have_none():
    progress = _progress()
    for kp_id in "abcd":
        progress.mastery_levels[kp_id] = 1.0
    assert current_objective(progress) is None
    progress.mastery_levels["d"] = 0.0
    assert current_objective(progress)["kp_id"] == "d"


def test_estimated_finish_projects_the_learners_own_pace():
    now = 1_000 * DAY
    progress = _progress()
    progress.mastery_levels.update({"a": 1.0, "b": 1.0})
    # First answer 4 days ago, answers on 3 distinct days: 2 objectives in 4 days.
    progress.quiz_attempts = [
        _attempt("a", True, now - 4 * DAY),
        _attempt("b", True, now - 2 * DAY),
        _attempt("c", False, now - 1),
    ]
    assert estimated_finish_at(progress, now=now) == pytest.approx(now + 2 * 2 * DAY)


def test_estimated_finish_needs_assessed_progress_on_two_days():
    now = 1_000 * DAY + 3600
    progress = _progress()
    progress.quiz_attempts = [_attempt("a", False, now - 3 * DAY), _attempt("a", False, now)]
    assert estimated_finish_at(progress, now=now) is None  # nothing mastered yet
    progress.mastery_levels["a"] = 1.0
    progress.quiz_attempts = [_attempt("a", True, now - 60), _attempt("a", True, now)]
    assert estimated_finish_at(progress, now=now) is None  # one day of study only
    progress.learner_mastery_overrides["b"] = LearnerMasteryOverride(knowledge_point_id="b")
    for kp_id in "cd":
        progress.mastery_levels[kp_id] = 1.0
    assert estimated_finish_at(progress, now=now) is None  # nothing left


# ── start this level ───────────────────────────────────────────────────────


def test_started_level_outranks_order_and_reviews_until_mastered(tmp_path):
    store = LearningStore(root=tmp_path)
    service = LearningService(store)
    store.save(_progress())

    progress = service.start_objective("p1", "d")

    assert progress.focus_objective.knowledge_point_id == "d"
    step = policy.next_objective(progress)
    assert step.knowledge_point_id == "d" and step.action == "probe"
    assert "chose to start" in step.reason
    assert current_objective(progress)["kp_id"] == "d"
    progress.mastery_levels["d"] = 1.0
    assert policy.next_objective(progress).knowledge_point_id == "a"
    assert any(e.event_type == "objective.focus_selected" for e in store.list_events("p1"))


def test_start_refuses_mastered_and_unknown_levels_and_lifts_a_deferral(tmp_path):
    store = LearningStore(root=tmp_path)
    service = LearningService(store)
    progress = _progress()
    progress.mastery_levels["a"] = 1.0
    store.save(progress)
    service.defer_objective("p1", "c")

    with pytest.raises(ValueError, match="already mastered"):
        service.start_objective("p1", "a")
    with pytest.raises(MasteryInteractionError):
        service.start_objective("p1", "zzz")
    assert "c" not in service.start_objective("p1", "c").deferred_objectives
    assert service.reset_path("p1").focus_objective is None


# ── 待重新评估 ──────────────────────────────────────────────────────────────


def test_reassessment_makes_the_review_due_now_and_the_next_answer_clears_it(tmp_path):
    store = LearningStore(root=tmp_path)
    service = LearningService(store)
    progress = _progress()
    for index in range(3):
        _answer(service, progress, "a", True, f"q{index}")
    store.save(progress)
    assert policy.is_assessed_mastered(progress, store.load("p1").modules[0].knowledge_points[0])
    assert not policy.due_reviews(store.load("p1"))

    flagged = service.request_reassessment("p1", "a")

    assert "a" in flagged.reassessment_required
    assert [task.knowledge_point_id for task in policy.due_reviews(flagged)] == ["a"]
    assert policy.next_objective(flagged).action == "review"
    assert any(
        event.event_type == "objective.reassessment_requested" for event in store.list_events("p1")
    )
    time.sleep(0.01)
    _answer(service, flagged, "a", True, "q-review")
    assert "a" not in flagged.reassessment_required


def test_reassessment_drops_a_learner_claim_and_refuses_unmastered(tmp_path):
    store = LearningStore(root=tmp_path)
    service = LearningService(store)
    store.save(_progress())
    service.set_learner_mastery_override("p1", "a", mastered=True)

    flagged = service.request_reassessment("p1", "a")

    assert "a" not in flagged.learner_mastery_overrides
    assert policy.next_objective(flagged).knowledge_point_id == "a"
    with pytest.raises(ValueError, match="Only a mastered objective"):
        service.request_reassessment("p1", "b")
    with pytest.raises(MasteryInteractionError):
        service.request_reassessment("p1", "nope")


# ── steps of the current level ─────────────────────────────────────────────


def _record_explanation(store: LearningStore, summary: str) -> None:
    def note(tx):
        tx.progress.explained_objectives["a"] = {"summary": summary, "timestamp": time.time()}
        tx.emit("objective.explained", {"knowledge_point_id": "a", "summary": summary})

    store.mutate("p1", note)


def _steps(store: LearningStore) -> dict:
    return objective_steps(
        store.load("p1"),
        "a",
        interactions=store.list_interactions("p1"),
        events=store.list_events_of_types("p1", STEP_EVENT_TYPES),
    )


def test_steps_follow_examples_explanation_checkpoint_and_check(tmp_path):
    store = LearningStore(root=tmp_path)
    service = LearningService(store)
    store.save(_progress())

    progress = store.load("p1")
    _answer(service, progress, "a", True, "ex1")  # tried first, right
    _answer(service, progress, "a", False, "ex2")  # tried first, wrong
    store.save(progress)
    service.diagnose_error(
        "p1", error_type=progress.error_records[0].error_type, diagnosis="forgot the chain rule",
        question_id="ex2",
    )
    time.sleep(0.01)
    _record_explanation(store, "Why the chain rule multiplies by y'")
    _record_explanation(store, "Second part: implicit terms")

    steps = _steps(store)
    assert [(s["kind"], s["status"]) for s in steps["steps"]] == [
        ("example", "done"),
        ("example", "warn"),
        ("explanation", "active"),
        ("check", "waiting"),
    ]
    assert steps["steps"][1]["detail"] == "forgot the chain rule"
    assert steps["steps"][2]["parts"] == 2
    assert steps["steps"][2]["title"] == "Second part: implicit terms"

    time.sleep(0.01)
    progress = store.load("p1")
    _answer(service, progress, "a", False, "chk1")  # wrong after teaching: a checkpoint
    _answer(service, progress, "a", True, "chk2")
    store.save(progress)

    steps = _steps(store)
    assert [(s["kind"], s["status"]) for s in steps["steps"]] == [
        ("example", "done"),
        ("example", "warn"),
        ("explanation", "done"),
        ("checkpoint", "active"),
        ("check", "waiting"),
    ]
    checkpoint = steps["steps"][3]
    assert checkpoint["question_id"] == "chk1"
    assert checkpoint["follow_up"] == 1 and checkpoint["follow_up_correct"] == 1
    # Strict standard: history [T, F, F, T] needs a run of right answers to reach 0.9.
    assert steps["correct_streak"] == 1
    assert steps["needed"] == steps["gate"]["remaining"] + 1
    assert steps["gate"]["kind"] == "consecutive_correct"


def test_gate_run_length_matches_the_scoring_function():
    progress = _progress()
    kp = progress.modules[0].knowledge_points[0]
    assert gate_progress(progress, kp)["needed"] == 3  # strict: three in a row
    progress.pass_standard = "standard"
    assert gate_progress(progress, kp)["needed"] == 2
    progress.quiz_attempts = [_attempt("a", True, 1.0), _attempt("a", True, 2.0)]
    progress.mastery_levels["a"] = 0.8
    gate = gate_progress(progress, kp)
    assert gate["correct_streak"] == 2 and gate["remaining"] == 0 and gate["passed"] is True


def test_teach_first_untouched_level_starts_with_the_explanation(tmp_path):
    store = LearningStore(root=tmp_path)
    progress = _progress()
    progress.learner_profile = LearnerProfile(teaching_strategy="teach_first")
    store.save(progress)

    steps = _steps(store)

    assert [(s["kind"], s["status"]) for s in steps["steps"]] == [
        ("explanation", "active"),
        ("check", "waiting"),
    ]
    assert steps["steps"][0]["parts"] == 0


def test_probe_first_untouched_level_has_only_the_check(tmp_path):
    store = LearningStore(root=tmp_path)
    store.save(_progress())
    assert [(s["kind"], s["status"]) for s in _steps(store)["steps"]] == [("check", "active")]
    assert objective_steps(store.load("p1"), "missing", interactions=[], events=[]) is None


# ── per-level teaching order ("学习方式", 2026-12-03) ───────────────────────


def test_a_level_can_have_its_own_teaching_order(tmp_path):
    store = LearningStore(root=tmp_path)
    progress = _progress()
    progress.learner_profile = LearnerProfile(
        teaching_strategy="probe_first", objective_strategies={"a": "teach_first"}
    )
    store.save(progress)
    loaded = store.load("p1")

    assert policy.effective_teaching_strategy(loaded, "a") == "teach_first"
    assert policy.effective_teaching_strategy(loaded, "c") == "probe_first"
    assert policy.next_objective(loaded).action == "teach"
    steps = _steps(store)
    assert steps["teaching_strategy"] == "teach_first" and steps["strategy_override"] is True
    assert [s["kind"] for s in steps["steps"]] == ["explanation", "check"]

    outline = path_outline(loaded, confirmed_at=None)
    assert outline["teaching_strategy"] == "probe_first" and outline["outline_locked"] is False
    levels = {kp["id"]: kp for module in outline["modules"] for kp in module["knowledge_points"]}
    assert (levels["a"]["teaching_strategy"], levels["a"]["strategy_override"]) == ("teach_first", True)
    assert (levels["c"]["teaching_strategy"], levels["c"]["strategy_override"]) == ("probe_first", False)


def test_a_teach_first_path_can_keep_one_level_examples_first(tmp_path):
    progress = _progress()
    progress.learner_profile = LearnerProfile(
        teaching_strategy="teach_first", objective_strategies={"a": "probe_first"}
    )
    assert policy.next_objective(progress).action == "probe"
    progress.learner_mastery_overrides["a"] = LearnerMasteryOverride(knowledge_point_id="a")
    assert policy.next_objective(progress).knowledge_point_id == "b"
    assert policy.next_objective(progress).action == "teach"


def test_overrides_for_objectives_no_longer_on_the_path_are_ignored_and_dropped(tmp_path):
    store = LearningStore(root=tmp_path)
    progress = _progress()
    progress.learner_profile = LearnerProfile(objective_strategies={"a": "teach_first", "gone": "teach_first"})
    assert policy.objective_strategy_overrides(progress) == {"a": "teach_first"}
    assert policy.effective_teaching_strategy(progress, "gone") == "probe_first"
    store.save(progress)

    # Removing "a" from the outline drops its override with its other state.
    kept = store.load("p1").modules
    kept[0].knowledge_points = [kept[0].knowledge_points[1]]
    LearningService(store).replace_modules_for_path("p1", kept)
    assert store.load("p1").learner_profile.objective_strategies == {}


def test_profiles_written_before_per_level_orders_still_load():
    profile = LearnerProfile.model_validate({"teaching_strategy": "teach_first", "notes": "x"})
    assert profile.objective_strategies == {}
    assert LearnerProfile().is_empty()
    assert not LearnerProfile(objective_strategies={"a": "teach_first"}).is_empty()


def test_set_teaching_strategy_sets_clears_and_fences(tmp_path):
    from deeptutor.learning.storage import LearningConflictError

    store = LearningStore(root=tmp_path)
    store.save(_progress())
    service = LearningService(store)
    start = store.load("p1").version

    progress = service.set_teaching_strategy("p1", "teach_first", kp_id="c")
    assert progress.learner_profile.objective_strategies == {"c": "teach_first"}
    assert progress.version == start + 1
    # The same value again changes nothing and does not advance the revision.
    assert service.set_teaching_strategy("p1", "teach_first", kp_id="c").version == start + 1

    progress = service.set_teaching_strategy("p1", "teach_first")
    assert progress.learner_profile.teaching_strategy == "teach_first"
    progress = service.set_teaching_strategy("p1", None, kp_id="c")
    assert progress.learner_profile.objective_strategies == {}
    assert policy.effective_teaching_strategy(progress, "c") == "teach_first"

    with pytest.raises(MasteryInteractionError):
        service.set_teaching_strategy("p1", "teach_first", kp_id="missing")
    with pytest.raises(ValueError):
        service.set_teaching_strategy("p1", "lecture_only", kp_id="c")
    with pytest.raises(ValueError):
        service.set_teaching_strategy("p1", None)
    with pytest.raises(LearningConflictError):
        service.set_teaching_strategy("p1", "probe_first", kp_id="c", expected_revision=0)
    events = [event.event_type for event in store.list_events_of_types("p1", ("path.teaching_strategy_changed",))]
    assert len(events) == 3


# ── last review time on the review list (2026-12-03) ────────────────────────


def test_reviews_carry_when_the_objective_was_last_reviewed():
    from deeptutor.api.routers.mastery_path import _review_queue
    from deeptutor.learning.models import LearningEvidence, RepetitionState, ReviewTask

    progress = _progress()
    now = time.time()
    for kp_id in ("a", "b"):
        progress.mastery_levels[kp_id] = 0.95
    progress.learning_evidence = [
        LearningEvidence(knowledge_point_id="a", assessment_type="quiz", result="correct", timestamp=now - 5 * DAY),
        LearningEvidence(knowledge_point_id="b", assessment_type="quiz", result="correct", timestamp=now - 3 * DAY),
    ]
    progress.review_queue = [
        ReviewTask(
            id="review_a", knowledge_point_id="a", knowledge_type=KnowledgeType.PROCEDURE, due_at=now,
            priority=1, state=RepetitionState(next_review_at=now, last_review_at=now - 2 * DAY),
        ),
        ReviewTask(
            id="review_b", knowledge_point_id="b", knowledge_type=KnowledgeType.PROCEDURE, due_at=now,
            priority=1, state=RepetitionState(next_review_at=now),
        ),
    ]
    reviews = {item["knowledge_point_id"]: item for item in _review_queue(progress, now=now)}
    # A review sets it; before the first review, the assessment that scheduled it.
    assert reviews["a"]["last_reviewed_at"] == pytest.approx(now - 2 * DAY)
    assert reviews["b"]["last_reviewed_at"] == pytest.approx(now - 3 * DAY)
