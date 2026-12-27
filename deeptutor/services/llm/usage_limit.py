"""Learners' daily AI limit (spec 2026-11-03 batch 3 §8, 2026-11-05 §2).

Counted in tokens from the account's own usage ledger (``usage_ledger``),
from local midnight. Every learner is limited; administrators are not. Calls
made on an author's behalf — grading a practice set's answers — run under
:func:`exempt` and are recorded but not counted.

A turn that was admitted runs to its end: only its first call is checked.
"""

from __future__ import annotations

from collections.abc import Iterator
from contextlib import closing, contextmanager
from contextvars import ContextVar
from datetime import datetime, timedelta
import json
from pathlib import Path
import sqlite3

EXEMPT_PREFIX = "exempt:"
LIMIT_MESSAGE = "Today's AI usage is used up. Come back tomorrow."

_exempt: ContextVar[bool] = ContextVar("ai_usage_exempt", default=False)


from deeptutor.services.llm.exceptions import LLMError


class AiLimitReached(LLMError):
    """An ``LLMError`` so error mapping passes it on as itself, never as a vague API error."""

    def __init__(self) -> None:
        super().__init__(LIMIT_MESSAGE)

    def __str__(self) -> str:
        # The plain sentence, translated by the client; no provider prefix.
        return LIMIT_MESSAGE


@contextmanager
def exempt() -> Iterator[None]:
    """Calls made inside are not counted against the learner's limit."""
    token = _exempt.set(True)
    try:
        yield
    finally:
        _exempt.reset(token)


def is_exempt() -> bool:
    return _exempt.get()


# ── the school default ─────────────────────────────────────


def _settings_file() -> Path:
    from deeptutor.multi_user import paths

    return paths.SYSTEM_ROOT / "auth" / "ai_usage.json"


def school_default_daily_tokens() -> int:
    """``0`` (no limit) unless an administrator set one."""
    try:
        value = json.loads(_settings_file().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return 0
    tokens = value.get("default_daily_tokens") if isinstance(value, dict) else None
    return tokens if isinstance(tokens, int) and not isinstance(tokens, bool) and tokens >= 0 else 0


def set_school_default_daily_tokens(tokens: int) -> int:
    from deeptutor.multi_user.roles import AI_DAILY_TOKENS_MAX
    from deeptutor.utils.secret_files import ensure_private_directory

    if isinstance(tokens, bool) or not isinstance(tokens, int) or not 0 <= tokens <= AI_DAILY_TOKENS_MAX:
        raise ValueError("Choose a daily limit between 0 (no limit) and 100000000 tokens.")
    path = _settings_file()
    ensure_private_directory(path.parent)
    temporary = path.with_suffix(".tmp")
    temporary.write_text(json.dumps({"default_daily_tokens": tokens}), encoding="utf-8")
    temporary.replace(path)
    return tokens


# ── counting ───────────────────────────────────────────────


def day_start(now: datetime | None = None) -> float:
    now = now or datetime.now()
    return now.replace(hour=0, minute=0, second=0, microsecond=0).timestamp()


def used_today(path: Path) -> int:
    """Tokens counted since local midnight in one account's ledger."""
    if not path.exists():
        return 0
    try:
        with closing(sqlite3.connect(f"{path.as_uri()}?mode=ro", uri=True, timeout=5)) as conn:
            if not conn.execute("SELECT 1 FROM sqlite_master WHERE name = 'llm_calls'").fetchone():
                return 0
            rows = conn.execute(
                "SELECT usage_json FROM llm_calls WHERE started_at >= ? AND source NOT LIKE ?",
                (day_start(), f"{EXEMPT_PREFIX}%"),
            ).fetchall()
    except sqlite3.Error:
        return 0
    total = 0
    for (raw,) in rows:
        try:
            total += int(json.loads(raw).get("total_tokens") or 0)
        except (ValueError, TypeError, AttributeError):
            continue
    return total


def _account_ledger(user_id: str, *, is_admin: bool) -> Path:
    """One account's ledger, by id, without creating its folders."""
    from deeptutor.multi_user.paths import get_path_service_for_scope, scope_for_user

    return get_path_service_for_scope(scope_for_user(user_id, is_admin=is_admin)).get_user_root() / "usage.sqlite3"


def _tokens_by_day(path: Path, since: float) -> dict[str, int]:
    """Counted tokens per local day since ``since``; an account that never asked has none."""
    if not path.exists():
        return {}
    days: dict[str, int] = {}
    try:
        with closing(sqlite3.connect(f"{path.as_uri()}?mode=ro", uri=True, timeout=5)) as conn:
            if not conn.execute("SELECT 1 FROM sqlite_master WHERE name = 'llm_calls'").fetchone():
                return {}
            for at, raw in conn.execute(
                "SELECT started_at, usage_json FROM llm_calls WHERE started_at >= ? AND source NOT LIKE ?",
                (since, f"{EXEMPT_PREFIX}%"),
            ):
                try:
                    tokens = int(json.loads(raw).get("total_tokens") or 0)
                except (ValueError, TypeError, AttributeError):
                    continue
                day = datetime.fromtimestamp(at).date().isoformat()
                days[day] = days.get(day, 0) + tokens
    except sqlite3.Error:
        return {}
    return days


def platform_overview(accounts: list[dict], days: int, now: datetime | None = None) -> dict:
    """The platform's AI per day, and each account's today against its limit.

    Numbers only: what an account asked, or where, is not part of it.
    """
    from deeptutor.multi_user.roles import effective_ai_daily_tokens

    now = now or datetime.now()
    first = now.date() - timedelta(days=days - 1)
    since = datetime.combine(first, datetime.min.time()).timestamp()
    today = now.date().isoformat()
    total = {
        (first + timedelta(days=i)).isoformat(): {"learners": 0, "admins": 0, "people": 0} for i in range(days)
    }
    rows = []
    for account in accounts:
        user_id = str(account.get("id") or "")
        if not user_id:
            continue
        is_admin = str(account.get("role") or "") == "admin"
        used = _tokens_by_day(_account_ledger(user_id, is_admin=is_admin), since)
        for day, tokens in used.items():
            if day in total and tokens:
                total[day]["admins" if is_admin else "learners"] += tokens
                total[day]["people"] += 1
        rows.append({
            "user_id": user_id,
            "used": used.get(today, 0),
            # Administrators are not limited.
            "limit": 0 if is_admin else effective_ai_daily_tokens(user_id),
        })
    return {"days": [{"day": day, **values} for day, values in total.items()], "accounts": rows}


def _learner() -> str | None:
    """The acting learner's id, or ``None`` for anyone who is not limited.

    Spec 2026-11-05 §2: every learner is limited, whatever their stored role;
    administrators are not.
    """
    from deeptutor.multi_user.context import get_current_user_or_none

    user = get_current_user_or_none()
    if user is None or not user.id or user.is_admin:
        return None
    from deeptutor.multi_user.roles import current_role

    try:
        return user.id if current_role() != "admin" else None
    except Exception:
        return None


def status_for_current_user() -> dict[str, int | None]:
    """``{limit, used, remaining_percent}``; ``limit`` is ``0`` when there is none."""
    learner = _learner()
    if learner is None:
        return {"limit": 0, "used": 0, "remaining_percent": None}
    from deeptutor.multi_user.roles import effective_ai_daily_tokens

    from .usage_ledger import ledger_path

    limit = effective_ai_daily_tokens(learner)
    used = used_today(ledger_path())
    if not limit:
        return {"limit": 0, "used": used, "remaining_percent": None}
    return {"limit": limit, "used": used, "remaining_percent": max(0, round(100 * (limit - used) / limit))}


def admit_call(collector: object | None) -> None:
    """Refuse a learner's call once today's tokens reached their limit.

    Within a turn (``collector``) only the first call is checked, so an
    answer that started is never cut off halfway.
    """
    if is_exempt():
        return
    if collector is not None and getattr(collector, "ai_limit_admitted", False):
        return
    learner = _learner()
    if learner is not None:
        from deeptutor.multi_user.roles import effective_ai_daily_tokens

        from .usage_ledger import ledger_path

        limit = effective_ai_daily_tokens(learner)
        if limit and used_today(ledger_path()) >= limit:
            raise AiLimitReached()
    if collector is not None:
        try:
            setattr(collector, "ai_limit_admitted", True)
        except AttributeError:
            pass


__all__ = [
    "AiLimitReached", "LIMIT_MESSAGE", "admit_call", "exempt", "is_exempt", "platform_overview", "school_default_daily_tokens",
    "set_school_default_daily_tokens", "status_for_current_user", "used_today",
]
