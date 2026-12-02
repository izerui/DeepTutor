"""The single ranking of "what should the learner do next".

Every surface that recommends a next move — the course page, Course Study —
reads this list instead of deciding on its own, so two screens can never give
the same learner contradicting advice. Steps are data (a ``kind`` plus its
evidence); each surface renders its own copy for a kind.

Order, most urgent first:

1. Reviews that are due — something is about to be forgotten.
2. Open mistakes — a known gap.
3. A mastery path already in progress — a commitment already made.
4. The next uncovered syllabus unit — the learner's own plan.
5. Reading that was opened — material already in hand.
6. Planning — material attached but nothing built on it yet.

A course with nothing attached asks for material before anything else.
"""

from __future__ import annotations

from typing import Any


def _int(value: Any) -> int:
    try:
        return max(0, int(value or 0))
    except (TypeError, ValueError):
        return 0


def _rows(value: Any) -> list[dict[str, Any]]:
    return [item for item in (value or []) if isinstance(item, dict)]


def rank_next_steps(state: dict[str, Any]) -> list[dict[str, Any]]:
    """Ordered next steps for one course state (see ``build_course_state``)."""
    steps: list[dict[str, Any]] = []
    if not _rows(state.get("resources")):
        steps.append({"kind": "attach_material"})

    paths = _rows((state.get("mastery") or {}).get("paths"))
    bank = state.get("question_bank") or {}

    reviews: list[dict[str, Any]] = []
    practice_due = _int(bank.get("due"))
    if practice_due:
        reviews.append({"kind": "practice_review", "count": practice_due})
    for path in paths:
        due = _int(path.get("due_reviews"))
        if due:
            reviews.append(
                {
                    "kind": "path_review",
                    "path_id": str(path.get("path_id") or ""),
                    "name": str(path.get("name") or path.get("path_id") or ""),
                    "count": due,
                }
            )
    # The bigger backlog first; ties keep practice ahead of paths.
    reviews.sort(key=lambda step: -step["count"])
    steps.extend(reviews)

    wrong = _int(bank.get("wrong"))
    if wrong:
        weakest = max(
            _rows(bank.get("weak_categories")),
            key=lambda item: _int(item.get("wrong")),
            default=None,
        )
        if weakest and _int(weakest.get("wrong")):
            steps.append(
                {
                    "kind": "open_mistakes",
                    "name": str(weakest.get("name") or ""),
                    "count": _int(weakest.get("wrong")),
                }
            )
        else:
            steps.append({"kind": "open_mistakes", "name": "", "count": wrong})

    stalled = next(
        (
            path
            for path in paths
            if _int(path.get("objectives_total"))
            and _int(path.get("objectives_mastered")) < _int(path.get("objectives_total"))
        ),
        None,
    )
    if stalled:
        weak_points = stalled.get("weak_points") or []
        steps.append(
            {
                "kind": "continue_path",
                "path_id": str(stalled.get("path_id") or ""),
                "name": str(stalled.get("name") or stalled.get("path_id") or ""),
                "done": _int(stalled.get("objectives_mastered")),
                "total": _int(stalled.get("objectives_total")),
                "weak_point": str(weak_points[0]) if weak_points else "",
            }
        )

    syllabus = state.get("syllabus") or {}
    unit = syllabus.get("next")
    if isinstance(unit, dict) and unit.get("title"):
        steps.append(
            {
                "kind": "syllabus_next",
                "unit": {
                    "id": str(unit.get("id") or ""),
                    "title": str(unit.get("title") or ""),
                    "position": _int(unit.get("position")),
                },
                "covered": _int(syllabus.get("covered")),
                "total": _int(syllabus.get("total")),
            }
        )

    workspace = next(
        (item for item in _rows((state.get("reading") or {}).get("workspaces")) if _int(item.get("materials"))),
        None,
    )
    if workspace:
        steps.append(
            {
                "kind": "continue_reading",
                "workspace_id": str(workspace.get("workspace_id") or ""),
                "title": str(workspace.get("title") or ""),
                "materials": _int(workspace.get("materials")),
            }
        )

    if steps and steps[0]["kind"] == "attach_material":
        return steps
    steps.append({"kind": "plan"})
    return steps


#: Minutes per item for the checklist's time estimates. A heuristic, not a
#: measurement: a due review is one recall question plus feedback (~3 min);
#: an open mistake means re-reading the question, the explanation and trying
#: again (~5 min). Open-ended steps (continue a path, a syllabus unit,
#: reading, planning) get no estimate.
REVIEW_MINUTES = 3
MISTAKE_MINUTES = 5


def build_today_list(state: dict[str, Any]) -> list[dict[str, Any]]:
    """The subject page's "today" checklist: :func:`rank_next_steps` in full, plus context.

    Uses ``state["next_steps"]`` (computed by ``build_course_state``) so the
    checklist and every other surface share one order. Additions, none of
    which reorder the ranked steps:

    * ``{"kind": "materials_ready", "done": true, "count", "total"}`` first,
      when at least one attached resource is available;
    * every ranked step keeps its fields and gains ``minutes`` (an estimate
      for reviews and mistakes, see :data:`REVIEW_MINUTES`; ``None`` for
      open-ended steps). ``path_review`` gains the due objectives' names;
      ``continue_path`` gains ``current``, the level the path is on;
    * ``{"kind": "next_unit", "locked": true, ...}`` right after a path's
      ``continue_path``: the module after the current level's module, which
      the route reaches once the current level's module is done.
    """
    items: list[dict[str, Any]] = []
    resources = _rows(state.get("resources"))
    available = [row for row in resources if row.get("available")]
    if available:
        items.append(
            {"kind": "materials_ready", "done": True, "count": len(available), "total": len(resources)}
        )
    outlines = {
        str(outline.get("path_id") or ""): outline for outline in _rows(state.get("outline"))
    }
    steps = state.get("next_steps")
    if not isinstance(steps, list):
        steps = rank_next_steps(state)
    for step in _rows(steps):
        item = dict(step)
        kind = item.get("kind")
        if kind in {"practice_review", "path_review"}:
            item["minutes"] = _int(item.get("count")) * REVIEW_MINUTES
        elif kind == "open_mistakes":
            item["minutes"] = _int(item.get("count")) * MISTAKE_MINUTES
        else:
            item["minutes"] = None
        outline = outlines.get(str(item.get("path_id") or ""))
        if kind == "path_review" and outline:
            item["objectives"] = [
                str(row.get("name") or "") for row in _rows(outline.get("due")) if row.get("name")
            ]
        if kind == "continue_path":
            item["current"] = outline.get("current") if outline else None
        items.append(item)
        if kind == "continue_path" and outline:
            locked = _next_unit(outline)
            if locked:
                items.append(locked)
    return items


def _next_unit(outline: dict[str, Any]) -> dict[str, Any] | None:
    current = outline.get("current")
    if not isinstance(current, dict):
        return None
    modules = _rows(outline.get("modules"))
    index = next(
        (
            position
            for position, module in enumerate(modules)
            if any(point.get("id") == current.get("kp_id") for point in _rows(module.get("knowledge_points")))
        ),
        None,
    )
    if index is None or index + 1 >= len(modules):
        return None
    following = modules[index + 1]
    return {
        "kind": "next_unit",
        "locked": True,
        "path_id": str(outline.get("path_id") or ""),
        "module_id": str(following.get("id") or ""),
        "module_name": str(following.get("name") or ""),
        "after": str(current.get("name") or ""),
        "after_kp_id": str(current.get("kp_id") or ""),
        "minutes": None,
    }


def _describe(step: dict[str, Any]) -> str:
    kind = step.get("kind")
    if kind == "attach_material":
        return "attach a textbook or knowledge base"
    if kind == "practice_review":
        return f"{step['count']} practice questions due for review"
    if kind == "path_review":
        return f"{step['count']} reviews due on path {step['name']} (id={step['path_id']})"
    if kind == "open_mistakes":
        where = f" in {step['name']}" if step.get("name") else ""
        return f"open mistakes{where} ({step['count']})"
    if kind == "continue_path":
        return f"continue path {step['name']} ({step['done']}/{step['total']} mastered, id={step['path_id']})"
    if kind == "syllabus_next":
        return f"syllabus unit {step['unit']['title']} ({step['covered']}/{step['total']} covered)"
    if kind == "continue_reading":
        return f"continue reading {step['title']} (id={step['workspace_id']})"
    return "plan this subject"


def describe_next_steps(steps: list[dict[str, Any]], *, limit: int = 3) -> str:
    """One line for a tutor: the same ranking, most urgent first."""
    if not steps:
        return "Recommended next: nothing ranked."
    shown = [f"{index}. {_describe(step)}" for index, step in enumerate(steps[:limit], start=1)]
    return "Next (as the course page ranks it): " + "; ".join(shown) + "."


__all__ = ["build_today_list", "describe_next_steps", "rank_next_steps"]
