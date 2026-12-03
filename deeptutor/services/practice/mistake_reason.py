"""Why this answer was wrong — the line under a wrong review on the practice page.

The prototype's result block reads "这次的错因：<one sentence>。和 11 月 20 日是同一类错。"
The question's original ``ai_judgment`` cannot say that: it belongs to the
attempt that first saved the question, not to the answer just given. So the
task model writes one sentence about *this* answer, and says whether it repeats
an earlier mistake on the same question (by pointing at one of them).

Never blocks a review
---------------------
The review is saved whether or not a reason arrives. The call runs under a
short timeout; a failure, a timeout or an unusable reply is an empty reason,
and nothing is stored, so the screen simply shows no line.

Stored on the review event
--------------------------
The reason lives on its ``practice_review_events`` row so the question's
timeline shows it after a reload. The result block asks for it as soon as the
answer is checked, usually before the learner presses a button that saves the
review; such a reason waits in ``practice_mistake_reasons`` under the review's
request ID and :meth:`PracticeStore.review` moves it onto the event.
"""

from __future__ import annotations

import asyncio
from dataclasses import dataclass
import json
import logging
import re
import sqlite3
import time
from typing import Any

from deeptutor.services.prompt.language import is_chinese as _is_zh

logger = logging.getLogger(__name__)

#: Bounded because the learner is looking at the result block while it runs.
LLM_TIMEOUT = 15.0
#: One sentence that reads at a glance; longer replies are dropped, not cut.
_MAX_REASON_CHARS = {"zh": 60, "en": 180}
#: How many earlier wrong attempts the model may compare against.
_MAX_EARLIER = 6
_MAX_FIELD_CHARS = 600
#: Reasons nobody saved a review for are cleared after a day.
_PENDING_TTL = 86400


class MistakeReasonError(ValueError):
    """The request cannot have a reason (a right answer, a different answer…)."""


@dataclass(frozen=True, slots=True)
class MistakeReason:
    reason: str
    same_as_at: float | None

    def to_dict(self) -> dict[str, Any]:
        return {"reason": self.reason, "same_as_at": self.same_as_at}


EMPTY = MistakeReason(reason="", same_as_at=None)


def is_wrong_outcome(outcome: dict) -> bool:
    """A review the learner got wrong or only partly: checked wrong, or —
    when nothing could be checked — rated "again" or "hard"."""
    correct = outcome.get("correct")
    if correct is False:
        return True
    return correct is None and outcome.get("rating") in {"again", "hard"}


# ── Reading and writing ──────────────────────────────────────────────────


def earlier_mistakes(
    conn: sqlite3.Connection, entry: dict, state: dict, exclude_request_id: str
) -> list[dict]:
    """Earlier wrong attempts on this question, oldest first, as the timeline dates them."""
    from .insight import review_events, timeline

    events = timeline(entry, state, review_events(conn, int(entry["id"])))
    earlier = []
    for event in events:
        if event.get("request_id") == exclude_request_id:
            continue
        if event["kind"] == "captured":
            if event["correct"] is not False:
                continue
            reason = str(entry.get("ai_judgment") or "")
        else:
            if event["correct"] is not False:
                continue
            reason = event.get("reason") or ""
        earlier.append({"at": event["at"], "answer": event["answer"], "reason": reason})
    return earlier[-_MAX_EARLIER:]


def stored_reason(conn: sqlite3.Connection, request_id: str) -> MistakeReason | None:
    row = conn.execute(
        "SELECT mistake_reason AS reason, mistake_same_as_at AS same_as_at "
        "FROM practice_review_events WHERE request_id=? AND mistake_reason IS NOT NULL",
        (request_id,),
    ).fetchone()
    if row is None:
        row = conn.execute(
            "SELECT reason, same_as_at FROM practice_mistake_reasons WHERE request_id=?",
            (request_id,),
        ).fetchone()
    if row is None:
        return None
    return MistakeReason(reason=str(row["reason"] or ""), same_as_at=row["same_as_at"])


def save_reason(
    conn: sqlite3.Connection, entry_id: int, request_id: str, answer: str, value: MistakeReason
) -> MistakeReason:
    """Put *value* on the review event, or park it until the review is saved.

    Whichever write lands first wins, so two concurrent requests for the same
    review agree on one reason.
    """
    conn.execute("BEGIN IMMEDIATE")
    event = conn.execute(
        "SELECT entry_id, answer, mistake_reason FROM practice_review_events WHERE request_id=?",
        (request_id,),
    ).fetchone()
    if event is not None:
        if event["entry_id"] == entry_id and event["answer"] == answer:
            conn.execute(
                "UPDATE practice_review_events SET mistake_reason=?, mistake_same_as_at=? "
                "WHERE request_id=? AND mistake_reason IS NULL",
                (value.reason, value.same_as_at, request_id),
            )
    else:
        now = time.time()
        conn.execute(
            "DELETE FROM practice_mistake_reasons WHERE created_at < ?", (now - _PENDING_TTL,)
        )
        conn.execute(
            "INSERT OR IGNORE INTO practice_mistake_reasons"
            "(request_id, entry_id, answer, reason, same_as_at, created_at) VALUES(?, ?, ?, ?, ?, ?)",
            (request_id, entry_id, answer, value.reason, value.same_as_at, now),
        )
    return stored_reason(conn, request_id) or value


# ── Generation ───────────────────────────────────────────────────────────


_SYSTEM_EN = """You explain, in ONE short sentence, why a learner's answer to a practice question is wrong.

You are given the question, its options, the reference answer and explanation, the learner's answer this time, and their earlier wrong attempts on the same question (numbered, with the reason recorded then, if any).

Rules:
- The reason names the specific slip in THIS answer — the step, misconception or misread that leads to it. Not "the answer is wrong", not a restatement of the correct answer, not encouragement.
- Under 25 words, no markdown, no quotes, written to the learner ("you").
- same_as: the number of an earlier attempt that is the SAME KIND of mistake (same misconception), or 0 if none is, or you cannot tell. Same wrong option alone is not enough; the cause must match.

Reply with JSON only: {"reason": "...", "same_as": 0}"""

_SYSTEM_ZH = """你用**一句话**说明学习者这道练习题这次为什么答错。

给你的是题目、选项、参考答案和解析、学习者这次的答案，以及他之前在这道题上答错的记录（带编号，若当时记过错因也一并给出）。

规则：
- 错因要点出**这次答案**具体错在哪一步、哪个误解或看错了什么。不要写"答案错了"，不要复述正确答案，不要鼓励的话。
- 不超过 30 个字，不用 markdown、不加引号，直接对学习者说（可以省略主语）。
- same_as：如果之前某次答错和这次是**同一类错**（同一个误解），填那次的编号；没有或判断不了就填 0。只是选了同一个错误选项不够，原因要一致。

只回复 JSON：{"reason": "...", "same_as": 0}"""


def _clip(text: str) -> str:
    text = " ".join(str(text or "").split())
    return text if len(text) <= _MAX_FIELD_CHARS else text[:_MAX_FIELD_CHARS] + "…"


def _render(entry: dict, answer: str, earlier: list[dict], zh: bool) -> str:
    options = entry.get("options") or {}
    lines = [("# 题目\n" if zh else "# Question\n") + _clip(entry.get("question", ""))]
    if options:
        lines.append(
            ("# 选项\n" if zh else "# Options\n")
            + "\n".join(f"{key}. {_clip(text)}" for key, text in options.items())
        )
    lines.append(
        ("# 参考答案\n" if zh else "# Reference answer\n")
        + (_clip(entry.get("correct_answer", "")) or ("（无）" if zh else "(none)"))
    )
    if entry.get("explanation"):
        lines.append(("# 解析\n" if zh else "# Explanation\n") + _clip(entry["explanation"]))
    lines.append(
        ("# 这次的答案\n" if zh else "# Answer this time\n")
        + (_clip(answer) or ("（空）" if zh else "(empty)"))
    )
    if earlier:
        rows = []
        for number, item in enumerate(earlier, start=1):
            row = f"{number}. " + ("答案：" if zh else "answer: ") + (_clip(item["answer"]) or "-")
            if item.get("reason"):
                row += ("；当时的错因：" if zh else "; reason then: ") + _clip(item["reason"])
            rows.append(row)
        lines.append(("# 之前答错的记录\n" if zh else "# Earlier wrong attempts\n") + "\n".join(rows))
    else:
        lines.append(
            "# 之前答错的记录\n（没有，same_as 填 0。）"
            if zh
            else "# Earlier wrong attempts\n(None — same_as is 0.)"
        )
    return "\n\n".join(lines)


def _parse(raw: str, earlier: list[dict], language: str) -> MistakeReason:
    text = str(raw or "").strip()
    match = re.search(r"\{.*\}", text, re.S)
    if not match:
        return EMPTY
    try:
        data = json.loads(match.group(0))
    except ValueError:
        return EMPTY
    if not isinstance(data, dict):
        return EMPTY
    reason = " ".join(str(data.get("reason") or "").split())
    for mark in ("```", "「", "」", '"', "“", "”"):
        reason = reason.replace(mark, "")
    # The sentence's full stop comes from the UI template, in its own language.
    reason = reason.lstrip("-•*# ").rstrip("。.!！;；,，").strip()
    if reason.startswith(("这次的错因：", "这次的错因:", "错因：", "错因:")):
        reason = reason.split("：" if "：" in reason else ":", 1)[1].strip()
    limit = _MAX_REASON_CHARS["zh"] if _is_zh(language) else _MAX_REASON_CHARS["en"]
    if not reason or len(reason) > limit:
        return EMPTY
    same_as_at = None
    try:
        number = int(data.get("same_as") or 0)
    except (TypeError, ValueError):
        number = 0
    if 1 <= number <= len(earlier):
        same_as_at = float(earlier[number - 1]["at"])
    return MistakeReason(reason=reason, same_as_at=same_as_at)


async def generate(entry: dict, answer: str, earlier: list[dict]) -> MistakeReason:
    """One sentence about this wrong answer, or :data:`EMPTY`."""
    from deeptutor.services.settings.interface_settings import get_response_language

    try:
        language = get_response_language(default="en")
    except Exception:
        logger.debug("mistake-reason: response language unreadable", exc_info=True)
        language = "en"
    zh = _is_zh(language)
    try:
        from deeptutor.services.llm import complete
        from deeptutor.services.model_selection.tasks import TaskKind, task_llm_scope

        with task_llm_scope(TaskKind.PRACTICE_MISTAKE_REASON):
            raw = await asyncio.wait_for(
                complete(
                    prompt=_render(entry, answer, earlier, zh),
                    system_prompt=_SYSTEM_ZH if zh else _SYSTEM_EN,
                    temperature=0.2,
                    max_tokens=200,
                    max_retries=0,
                ),
                timeout=LLM_TIMEOUT,
            )
    except asyncio.TimeoutError:
        logger.debug("mistake-reason LLM call timed out")
        return EMPTY
    except Exception:
        logger.debug("mistake-reason LLM call failed", exc_info=True)
        return EMPTY
    return _parse(raw, earlier, language)


# ── Public API ───────────────────────────────────────────────────────────

_inflight: dict[tuple[str, str], asyncio.Task] = {}


async def explain(store, entry: dict, request_id: str, answer: str) -> dict[str, Any]:
    """The reason for the wrong answer submitted (or about to be) as *request_id*.

    *store* is the user's :class:`PracticeStore`. Raises
    :class:`MistakeReasonError` when the review is not a wrong one or belongs to
    a different question or answer. An empty reason is a normal answer.
    """
    from .answers import check_answer

    entry_id = int(entry["id"])

    def prepare() -> tuple[MistakeReason | None, list[dict]]:
        with store.connect() as conn:
            event = conn.execute(
                "SELECT entry_id, answer, rating, outcome_json FROM practice_review_events "
                "WHERE request_id=?",
                (request_id,),
            ).fetchone()
            if event is not None:
                if event["entry_id"] != entry_id or event["answer"] != answer:
                    raise MistakeReasonError("This review belongs to a different answer")
                try:
                    outcome = json.loads(event["outcome_json"] or "{}")
                except ValueError:
                    outcome = {}
                outcome.setdefault("rating", event["rating"])
                if not is_wrong_outcome(outcome):
                    raise MistakeReasonError("Only a wrong answer has a mistake reason")
            elif check_answer(entry, answer) is not False:
                # Before its review is saved, only a checked-wrong answer qualifies;
                # a self-assessed one asks again once its rating is saved.
                raise MistakeReasonError("Only a wrong answer has a mistake reason")
            existing = stored_reason(conn, request_id)
            if existing is not None:
                return existing, []
            state = store.state(entry_id)
            return None, earlier_mistakes(conn, entry, state, request_id)

    existing, earlier = await asyncio.to_thread(prepare)
    if existing is not None:
        return existing.to_dict()

    key = (str(store.db_path), request_id)
    task = _inflight.get(key)
    if task is None:

        async def run() -> MistakeReason:
            value = await generate(entry, answer, earlier)
            if not value.reason:
                return value

            def write() -> MistakeReason:
                with store.connect() as conn:
                    return save_reason(conn, entry_id, request_id, answer, value)

            return await asyncio.to_thread(write)

        task = asyncio.ensure_future(run())
        _inflight[key] = task
        task.add_done_callback(lambda _: _inflight.pop(key, None))
    try:
        value = await asyncio.shield(task)
    except Exception:
        logger.warning("Mistake reason for %s could not be saved", entry_id, exc_info=True)
        return EMPTY.to_dict()
    return value.to_dict()


__all__ = [
    "EMPTY",
    "MistakeReason",
    "MistakeReasonError",
    "explain",
    "generate",
    "is_wrong_outcome",
]
