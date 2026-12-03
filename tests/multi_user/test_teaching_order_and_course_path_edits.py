"""Per-level teaching order and course-assistant path edits (local extension, 2026-12-03).

The subject page shows each level's "学习方式" and lets the course assistant
change the attached Mastery Path in conversation. A learner's teaching order is
their own preference, so it may be set on a copy of an author's path too; the
outline of such a copy stays locked, exactly as the outline editor refuses it.
"""

from __future__ import annotations

import asyncio

import pytest

from deeptutor.capabilities.course_study.tools import course_edit, course_overview
from deeptutor.learning.storage import LearningStore


def _auth(name: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {name}"}


@pytest.fixture
def courses(tmp_path, monkeypatch):
    from deeptutor.services import courses as courses_module

    service = courses_module.CourseService(root=tmp_path / "courses")
    monkeypatch.setattr(courses_module, "get_course_service", lambda: service)
    return service


def _levels(path_id: str) -> list[tuple[str, str, str]]:
    progress = LearningStore().load(path_id)
    return [
        (module.id, kp.id, kp.name)
        for module in sorted(progress.modules, key=lambda m: m.order)
        for kp in module.knowledge_points
    ]


# ── REST ────────────────────────────────────────────────────────────────────


def test_rest_sets_path_and_level_teaching_order(teaching_http, author_draft, as_account):
    author_draft("sara", path_id="topic_own")
    client = teaching_http.client
    url = "/api/mastery-paths/topics/topic_own"
    topic = client.get(url, headers=_auth("sara")).json()
    assert topic["teaching_strategy"] == "probe_first" and topic["objective_strategies"] == {}
    revision = topic["path_revision"]
    with as_account("sara"):
        _, kp_id, _ = _levels("topic_own")[1]

    saved = client.put(
        f"{url}/objectives/{kp_id}/teaching-strategy",
        json={"strategy": "teach_first"},
        headers=_auth("sara"),
    )
    assert saved.status_code == 200
    body = saved.json()
    assert body["path_revision"] == revision + 1
    assert body["objective_strategies"] == {kp_id: "teach_first"}
    assert body["learner_profile"]["objective_strategies"] == {kp_id: "teach_first"}
    assert body["teaching_strategy"] == "probe_first"
    assert all("last_reviewed_at" in review for review in body["reviews"])

    default = client.put(f"{url}/teaching-strategy", json={"strategy": "teach_first"}, headers=_auth("sara"))
    assert default.status_code == 200 and default.json()["teaching_strategy"] == "teach_first"

    cleared = client.put(
        f"{url}/objectives/{kp_id}/teaching-strategy", json={"strategy": None}, headers=_auth("sara")
    )
    assert cleared.status_code == 200 and cleared.json()["objective_strategies"] == {}

    unknown = client.put(
        f"{url}/objectives/nope/teaching-strategy", json={"strategy": "teach_first"}, headers=_auth("sara")
    )
    assert unknown.status_code == 404
    bad = client.put(f"{url}/teaching-strategy", json={"strategy": None}, headers=_auth("sara"))
    assert bad.status_code == 422
    missing = client.put(
        "/api/mastery-paths/topics/topic_none/teaching-strategy",
        json={"strategy": "teach_first"},
        headers=_auth("sara"),
    )
    assert missing.status_code == 404
    with as_account("sara"):
        assert not LearningStore().exists("topic_none")


def test_a_joined_paths_teaching_order_is_the_learners_but_its_outline_is_not(
    teaching_http, author_draft, publish_template, as_account, courses
):
    from deeptutor.api.routers import mastery_path

    author_draft()
    publish_template(learners=("sara",))
    with as_account("sara"):
        [topic] = asyncio.run(mastery_path.list_topics())["topics"]
    path_id = topic["path_id"]
    with as_account("sara"):
        _, kp_id, _ = _levels(path_id)[0]

    client = teaching_http.client
    saved = client.put(
        f"/api/mastery-paths/topics/{path_id}/objectives/{kp_id}/teaching-strategy",
        json={"strategy": "teach_first"},
        headers=_auth("sara"),
    )
    assert saved.status_code == 200 and saved.json()["objective_strategies"] == {kp_id: "teach_first"}

    # The course assistant: the order changes, the outline is refused.
    with as_account("sara"):
        course = courses.create(name="Calculus")
        courses.attach_resource(course.id, kind="mastery_path", ref_id=path_id)
        result = asyncio.run(
            course_edit(
                "path_teaching_strategy",
                _course_id=course.id,
                level_id=kp_id,
                strategy="path_default",
            )
        )
        assert result.metadata["changed"] == "strategy"
        assert LearningStore().load(path_id).learner_profile.objective_strategies == {}
        before = _levels(path_id)
        with pytest.raises(ValueError, match="author"):
            asyncio.run(
                course_edit("path_add_level", _course_id=course.id, level_id=kp_id, name="Product rule")
            )
        with pytest.raises(ValueError, match="author"):
            asyncio.run(course_edit("path_rename", _course_id=course.id, name="Mine now"))
        assert _levels(path_id) == before


# ── course assistant ───────────────────────────────────────────────────────


def test_course_assistant_edits_the_attached_path(author_draft, as_account, courses):
    from deeptutor.learning import policy

    author_draft("sara", path_id="topic_own")
    with as_account("sara"):
        store = LearningStore()
        (module_id, limits, _), (_, derivatives, _), (_, chain, _) = _levels("topic_own")
        # Evidence on "Derivatives" must survive edits around it.
        def evidence(tx):
            tx.progress.mastery_levels[derivatives] = 0.8
            tx.touch()

        store.mutate("topic_own", evidence)
        course = courses.create(name="Calculus")
        courses.attach_resource(course.id, kind="mastery_path", ref_id="topic_own")

        overview = asyncio.run(course_overview(_course_id=course.id)).content
        assert "path_id=topic_own" in overview
        assert f"id={derivatives}" in overview and "teaching=probe_first" in overview

        added = asyncio.run(
            course_edit("path_add_level", _course_id=course.id, level_id=derivatives, name="Product rule")
        )
        assert added.metadata == {
            "course_id": course.id,
            "action": "path_add_level",
            "path_id": "topic_own",
            "changed": "outline",
            "path_revision": store.load("topic_own").version,
        }
        names = [name for _, _, name in _levels("topic_own")]
        assert names == ["Limits", "Derivatives", "Product rule", "Chain rule"]
        progress = store.load("topic_own")
        new_id = _levels("topic_own")[2][1]
        assert new_id not in {limits, derivatives, chain}
        assert progress.mastery_levels.get(derivatives) == 0.8
        assert policy.objective_status(progress, policy.find_knowledge_point(progress, new_id)[0]) == "new"
        assert "level 3 Product rule" in added.content

        asyncio.run(
            course_edit("path_split_level", _course_id=course.id, level_id=chain, name="Implicit differentiation")
        )
        assert [name for _, _, name in _levels("topic_own")][-2:] == ["Chain rule", "Implicit differentiation"]

        asyncio.run(
            course_edit(
                "path_add_unit",
                _course_id=course.id,
                name="Integrals",
                levels=["Antiderivatives", "Definite integrals"],
            )
        )
        progress = store.load("topic_own")
        assert [module.name for module in progress.modules] == ["Calculus", "Integrals"]

        asyncio.run(course_edit("path_rename", _course_id=course.id, path_unit_id=module_id, name="Derivatives unit"))
        asyncio.run(course_edit("path_rename", _course_id=course.id, name="Calculus, my way"))
        progress = store.load("topic_own")
        assert progress.modules[0].name == "Derivatives unit" and progress.name == "Calculus, my way"
        assert progress.mastery_levels.get(derivatives) == 0.8

        result = asyncio.run(
            course_edit("path_teaching_strategy", _course_id=course.id, level_id=derivatives, strategy="teach_first")
        )
        assert result.metadata["changed"] == "strategy"
        assert policy.effective_teaching_strategy(store.load("topic_own"), derivatives) == "teach_first"
        assert "teaching=teach_first (own)" in asyncio.run(course_overview(_course_id=course.id)).content

        # Renaming a level is a new objective to the engine: say so, and its
        # per-level order goes with the old id.
        renamed = asyncio.run(
            course_edit("path_rename", _course_id=course.id, level_id=derivatives, name="Derivative rules")
        )
        assert "starts unstudied" in renamed.content
        assert store.load("topic_own").learner_profile.objective_strategies == {}
        assert store.list_events_of_types("topic_own", ("topic.map_edited",))


def test_course_assistant_refuses_paths_not_attached_and_bad_requests(author_draft, as_account, courses):
    author_draft("sara", path_id="topic_own")
    author_draft("sara", path_id="topic_other")
    with as_account("sara"):
        course = courses.create(name="Calculus")
        with pytest.raises(ValueError, match="no Mastery Path"):
            asyncio.run(course_edit("path_rename", _course_id=course.id, name="X path"))
        courses.attach_resource(course.id, kind="mastery_path", ref_id="topic_own")
        with pytest.raises(ValueError, match="not attached"):
            asyncio.run(course_edit("path_rename", _course_id=course.id, path_id="topic_other", name="X path"))
        with pytest.raises(ValueError, match="not on this path"):
            asyncio.run(course_edit("path_add_level", _course_id=course.id, level_id="nope", name="Level"))
        with pytest.raises(ValueError, match="at least one level"):
            asyncio.run(course_edit("path_add_unit", _course_id=course.id, name="Empty unit"))
        with pytest.raises(ValueError, match="strategy"):
            asyncio.run(course_edit("path_teaching_strategy", _course_id=course.id, strategy="lecture"))
        courses.attach_resource(course.id, kind="mastery_path", ref_id="topic_other")
        with pytest.raises(ValueError, match="several"):
            asyncio.run(course_edit("path_rename", _course_id=course.id, name="X path"))
        assert LearningStore().load("topic_other").name == "Calculus I"
