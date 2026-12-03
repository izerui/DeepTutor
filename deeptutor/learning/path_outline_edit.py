"""Small outline edits on a mastery path (local extension, 2026-12-03).

The subject page's course assistant changes the attached path in conversation:
"加一个单元", "第 6 关加上…", "把参数方程求导拆成第 7 关", rename a level.
Each edit here is expressed as the complete edited outline and saved through
the same engine the web outline editor (``PUT /mastery-paths/topics/{id}/map``)
uses — ``topic_generation.materialize_modules`` (strict, existing ids proven)
then ``LearningService.replace_modules_for_path`` with ``topic.map_edited`` —
so objective identity, evidence, an open question and the revision are handled
exactly as for a hand edit. Kept ids keep their evidence; every added level
gets a fresh id and starts ``new``.

The caller (the course tool) checks the path is attached to its course; this
module checks the rest: the outline is not an author's
(``teaching.instances.ensure_outline_mutable``), the path exists, and no
tutoring turn holds the path's lease.
"""

from __future__ import annotations

from contextlib import contextmanager
from typing import Any
import uuid

from deeptutor.learning.models import LearningProgress
from deeptutor.learning.objective_relations import RelationRefs, normalize_refs
from deeptutor.learning.storage import LearningStore

#: Lease owner recorded while the course assistant edits a path.
_LEASE_SESSION = "__course_assistant__"


class OutlineEditError(ValueError):
    """An edit the learner asked for that cannot be applied as stated."""


def editor_modules(progress: LearningProgress) -> list[dict[str, Any]]:
    """The current outline in the shape the outline editor submits."""
    return [
        {
            "id": module.id,
            "name": module.name,
            "objective": module.objective,
            "knowledge_points": [
                {
                    "id": kp.id,
                    "name": kp.name,
                    "type": kp.type.value,
                    "prerequisite_ids": list(kp.prerequisite_ids),
                    "topic_source_ids": list(kp.topic_source_ids),
                }
                for kp in module.knowledge_points
            ],
        }
        for module in sorted(progress.modules, key=lambda m: m.order)
    ]


def _find_module(modules: list[dict[str, Any]], module_id: str) -> dict[str, Any]:
    for module in modules:
        if module["id"] == module_id:
            return module
    raise OutlineEditError(f"Unit {module_id!r} is not on this path.")


def _find_level(modules: list[dict[str, Any]], kp_id: str) -> tuple[dict[str, Any], int]:
    for module in modules:
        for index, point in enumerate(module["knowledge_points"]):
            if point["id"] == kp_id:
                return module, index
    raise OutlineEditError(f"Level {kp_id!r} is not on this path.")


def _clean_name(name: str, what: str) -> str:
    clean = " ".join(str(name or "").split())[:200]
    if len(clean) < 2:
        raise OutlineEditError(f"The new {what} needs a name of at least 2 characters.")
    return clean


def _new_level(name: str, kp_type: str = "") -> dict[str, Any]:
    # A provisional id that is not an existing one: materialize mints a fresh
    # durable id, so the new level carries no one else's evidence.
    return {
        "id": f"new_{uuid.uuid4().hex[:12]}",
        "name": _clean_name(name, "level"),
        "type": str(kp_type or "concept").strip().lower() or "concept",
        "prerequisite_ids": [],
        "topic_source_ids": [],
    }


def add_unit(
    modules: list[dict[str, Any]],
    name: str,
    levels: list[str],
    *,
    after_unit_id: str = "",
) -> None:
    """A new unit with its levels, after ``after_unit_id`` or at the end."""
    names = [str(item or "") for item in levels or [] if str(item or "").strip()]
    if not names:
        raise OutlineEditError("A new unit needs at least one level.")
    unit = {
        "id": f"new_{uuid.uuid4().hex[:12]}",
        "name": _clean_name(name, "unit"),
        "objective": "",
        "knowledge_points": [_new_level(item) for item in names],
    }
    if after_unit_id:
        anchor = _find_module(modules, after_unit_id)
        modules.insert(modules.index(anchor) + 1, unit)
    else:
        modules.append(unit)


def add_level(
    modules: list[dict[str, Any]],
    name: str,
    *,
    unit_id: str = "",
    after_level_id: str = "",
    kp_type: str = "",
) -> None:
    """A new level right after ``after_level_id``, else at the end of ``unit_id``."""
    level = _new_level(name, kp_type)
    if after_level_id:
        module, index = _find_level(modules, after_level_id)
        module["knowledge_points"].insert(index + 1, level)
        return
    if not unit_id:
        raise OutlineEditError("Name the unit (or the level to insert after) for the new level.")
    _find_module(modules, unit_id)["knowledge_points"].append(level)


def split_level(
    modules: list[dict[str, Any]],
    level_id: str,
    name: str,
    *,
    rename_to: str = "",
    kp_type: str = "",
) -> None:
    """Split part of a level out into a new level right after it.

    The original level keeps its id and evidence (optionally renamed to what
    it still covers); the split-off part is a new level that starts ``new``.
    """
    module, index = _find_level(modules, level_id)
    if rename_to.strip():
        module["knowledge_points"][index]["name"] = _clean_name(rename_to, "level")
    level = _new_level(name, kp_type or module["knowledge_points"][index]["type"])
    module["knowledge_points"].insert(index + 1, level)


def rename(
    modules: list[dict[str, Any]],
    name: str,
    *,
    unit_id: str = "",
    level_id: str = "",
) -> None:
    """Rename one level or one unit."""
    if level_id:
        module, index = _find_level(modules, level_id)
        module["knowledge_points"][index]["name"] = _clean_name(name, "level")
        return
    if unit_id:
        _find_module(modules, unit_id)["name"] = _clean_name(name, "unit")
        return
    raise OutlineEditError("Name the unit or level to rename.")


def _relation_refs(modules: list[dict[str, Any]], applied: list[Any]) -> dict[str, RelationRefs]:
    """Carry each level's prerequisites and sources, like the editor endpoint."""
    refs: dict[str, RelationRefs] = {}
    for raw_module, module in zip(modules, applied, strict=True):
        for raw_point, point in zip(raw_module["knowledge_points"], module.knowledge_points, strict=True):
            refs[point.id] = RelationRefs(
                prerequisite_refs=normalize_refs(
                    raw_point.get("prerequisite_ids"), label="prerequisite"
                ),
                topic_source_refs=normalize_refs(
                    raw_point.get("topic_source_ids"), label="topic source"
                ),
            )
    return refs


@contextmanager
def path_lease(store: LearningStore, path_id: str):
    """Exclude a tutoring turn for the duration of the edit; never cancel one."""
    from deeptutor.learning.storage import PathLeaseConflictError

    # Taking a lease on a missing path would create an empty one.
    if not store.exists(path_id):
        raise OutlineEditError(f"Mastery path {path_id!r} was not found.")
    operation_id = f"course-{uuid.uuid4().hex}"
    try:
        store.acquire_path_lease(path_id, _LEASE_SESSION, operation_id, bind_session=False)
    except PathLeaseConflictError as exc:
        raise OutlineEditError(
            "This path is in use by a study session right now; try again when it finishes."
        ) from exc
    try:
        yield
    finally:
        store.release_path_lease(path_id, turn_id=operation_id)


def ensure_editable(store: LearningStore, path_id: str) -> LearningProgress:
    """The path exists, is open to this account, and its outline is the learner's."""
    from deeptutor.teaching.instances import ensure_instance_access, ensure_outline_mutable

    ensure_instance_access(path_id, store)
    ensure_outline_mutable(path_id, store)
    progress = store.load(path_id)
    if progress is None:
        raise OutlineEditError(f"Mastery path {path_id!r} was not found.")
    return progress


def apply_outline_edit(
    store: LearningStore,
    path_id: str,
    edit,
    *,
    session_id: str = "",
    turn_id: str = "",
) -> LearningProgress:
    """Apply ``edit(modules)`` to the current outline and save it.

    ``edit`` mutates the editor-shaped module list in place. The save is the
    outline editor's: strict materialization against the path's existing ids,
    then ``replace_modules_for_path`` with ``topic.map_edited``.
    """
    from deeptutor.learning.objective_relations import ObjectiveRelationError
    from deeptutor.learning.service import LearningService
    from deeptutor.learning.topic_generation import (
        MAX_MODULE_LIMIT,
        TopicGenerationError,
        materialize_modules,
    )

    ensure_editable(store, path_id)
    with path_lease(store, path_id):
        progress = store.load(path_id)
        if progress is None:
            raise OutlineEditError(f"Mastery path {path_id!r} was not found.")
        modules = editor_modules(progress)
        edit(modules)
        existing_points = {
            point.id: point for module in progress.modules for point in module.knowledge_points
        }
        existing_modules = {module.id: module for module in progress.modules}
        try:
            applied = materialize_modules(
                path_id,
                modules,
                strict=True,
                existing_module_ids=set(existing_modules),
                existing_objective_ids=set(existing_points),
                existing_objective_counts={
                    module.id: len(module.knowledge_points) for module in progress.modules
                },
                module_limit=MAX_MODULE_LIMIT,
            )
        except TopicGenerationError as exc:
            raise OutlineEditError(str(exc)) from exc
        # Settings the editor shape does not carry stay as they were.
        for module in applied:
            if module.id in existing_modules:
                module.pass_threshold = existing_modules[module.id].pass_threshold
            for point in module.knowledge_points:
                if point.id in existing_points:
                    point.required_visual_tasks = list(
                        existing_points[point.id].required_visual_tasks
                    )
        try:
            return LearningService(store).replace_modules_for_path(
                path_id,
                applied,
                event_type="topic.map_edited",
                session_id=session_id,
                turn_id=turn_id,
                relation_refs=_relation_refs(modules, applied),
            )
        except ObjectiveRelationError as exc:
            raise OutlineEditError(str(exc)) from exc


__all__ = [
    "OutlineEditError",
    "add_level",
    "add_unit",
    "apply_outline_edit",
    "editor_modules",
    "path_lease",
    "ensure_editable",
    "rename",
    "split_level",
]
