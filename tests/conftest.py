"""
Root conftest — shared fixtures for the entire test suite.
"""

from __future__ import annotations

from contextvars import ContextVar
import os
from pathlib import Path
from unittest.mock import MagicMock

import pytest

from deeptutor.core.capability_protocol import CapabilityManifest, TurnCapability
from deeptutor.core.context import Attachment, UnifiedContext
from deeptutor.runtime.stream_bus import StreamBus

# ---------------------------------------------------------------------------
# Loopback fixtures bypass the developer's proxy
# ---------------------------------------------------------------------------
#
# Several tests serve a fake provider on 127.0.0.1 and talk to it through a
# real SDK client. httpx/requests honour proxies from the environment and, on
# macOS, from the system configuration (``urllib.request.getproxies``), so a
# desktop proxy such as 127.0.0.1:7890 used to swallow those requests and
# answer 502 / ConnectError. A non-empty ``no_proxy`` makes the environment the
# proxy source and exempts loopback; real proxy behaviour stays testable
# through explicit monkeypatching.
for _key in ("NO_PROXY", "no_proxy"):
    _hosts = [item for item in os.environ.get(_key, "").split(",") if item.strip()]
    for _host in ("localhost", "127.0.0.1", "::1"):
        if _host not in _hosts:
            _hosts.append(_host)
    os.environ[_key] = ",".join(_hosts)


# ---------------------------------------------------------------------------
# Multi-user legacy migration guard
# ---------------------------------------------------------------------------


def _tree_snapshot(root: Path) -> frozenset[str]:
    if not root.is_dir():
        return frozenset()
    return frozenset(str(path) for path in root.rglob("*") if path.is_file())


#: Captured at import time — before any test can monkeypatch the roots — so the
#: guard below always watches the developer's real tree, whatever a test does.
_REAL_OWNER_SECRET_TREES: tuple[Path, ...] = ()
try:  # pragma: no cover - import-time wiring
    from deeptutor.multi_user.paths import ADMIN_WORKSPACE_ROOT as _REAL_ADMIN_ROOT
    from deeptutor.multi_user.paths import SYSTEM_ROOT as _REAL_SYSTEM_ROOT

    _REAL_OWNER_SECRET_TREES = (
        _REAL_SYSTEM_ROOT / "user-secrets",
        _REAL_SYSTEM_ROOT / "user-mcp",
        _REAL_SYSTEM_ROOT / "user-cli-apps",
        # Not per-owner, but the same failure: a test that forgets to redirect
        # the roots would record installs the developer's running instance then
        # offers to a chat turn, for apps that are not on disk.
        _REAL_ADMIN_ROOT / "cli-apps",
    )
except Exception:  # pragma: no cover
    pass


@pytest.fixture(autouse=True)
def _guard_real_owner_secrets():
    """A test must never write into the real per-account state trees.

    These hold OAuth refresh tokens, MCP credentials, and which CLI apps are
    installed. A test that redirects ``ADMIN_WORKSPACE_ROOT`` but forgets
    ``SYSTEM_ROOT`` — or that calls ``monkeypatch.undo()`` and so reverts a
    fixture's redirection — lands here, and without this guard the failure is
    silent: the test passes while the developer's tree quietly grows files named
    after fixture users.
    """
    before = {root: _tree_snapshot(root) for root in _REAL_OWNER_SECRET_TREES}
    yield
    for root, snapshot in before.items():
        added = _tree_snapshot(root) - snapshot
        if added:
            for path in added:
                Path(path).unlink(missing_ok=True)
            pytest.fail(
                "test wrote into the real per-account state tree "
                f"{root}: {sorted(added)}. Redirect paths.SYSTEM_ROOT and "
                "paths.ADMIN_WORKSPACE_ROOT (see "
                "tests/services/codex_auth/test_credential_location.py)."
            )


@pytest.fixture(autouse=True)
def _guard_legacy_multi_user_migration(monkeypatch):
    """Tests must never migrate the developer's real ``multi-user/`` tree.

    ``migrate_legacy_multi_user_tree`` runs on the auth/grants/workspace read
    paths, so any test that exercises those without full path isolation would
    otherwise move a real sibling ``multi-user/`` into ``data/``. Point the
    legacy root at a path that cannot exist and reset the once-flag;
    migration tests opt back in by patching the constants themselves.
    """
    from deeptutor.multi_user import paths

    monkeypatch.setattr(
        paths, "LEGACY_MULTI_USER_ROOT", Path("/nonexistent/deeptutor-legacy-multi-user")
    )
    monkeypatch.setattr(paths, "_legacy_migration_done", False)
    yield


@pytest.fixture(autouse=True)
def _isolate_codebuddy_login(monkeypatch):
    """Hide the developer's real CodeBuddy session from every test.

    The CodeBuddy provider reads the OAuth session the IDE plugin / CLI stores
    outside the repo, so without this a developer who is signed in gets
    different results than CI. Tests that exercise the signed-in path point the
    override at a fixture file.
    """
    from deeptutor.services import codebuddy_credentials

    monkeypatch.setenv(
        "DEEPTUTOR_CODEBUDDY_AUTH_FILE", str(Path("/nonexistent/codebuddy-auth.info"))
    )
    monkeypatch.setattr(
        codebuddy_credentials,
        "_local_storage_dir",
        lambda: Path("/nonexistent/codebuddy-local-storage"),
    )
    monkeypatch.delenv("CODEBUDDY_API_KEY", raising=False)
    monkeypatch.delenv("CODEBUDDY_BASE_URL", raising=False)
    monkeypatch.delenv("CODEBUDDY_INTERNET_ENVIRONMENT", raising=False)
    monkeypatch.delenv("DEEPTUTOR_CODEBUDDY_BACKEND", raising=False)
    yield


# ---------------------------------------------------------------------------
# StreamBus
# ---------------------------------------------------------------------------


@pytest.fixture
def stream_bus() -> StreamBus:
    """Fresh StreamBus for one test."""
    return StreamBus()


# ---------------------------------------------------------------------------
# UnifiedContext
# ---------------------------------------------------------------------------


@pytest.fixture
def minimal_context() -> UnifiedContext:
    """Context with just a user message."""
    return UnifiedContext(
        session_id="test-session",
        user_message="Hello",
        language="en",
    )


@pytest.fixture
def rich_context() -> UnifiedContext:
    """Context with attachments, tools, KB, and metadata."""
    return UnifiedContext(
        session_id="test-session",
        user_message="Explain RAG",
        conversation_history=[
            {"role": "user", "content": "What is AI?"},
            {"role": "assistant", "content": "AI is..."},
        ],
        enabled_tools=["rag", "web_search"],
        active_capability="deep_solve",
        knowledge_bases=["my-kb"],
        attachments=[Attachment(type="image", url="https://img.png")],
        config_overrides={"temperature": 0.7},
        language="en",
        metadata={"turn_id": "t-1"},
    )


# ---------------------------------------------------------------------------
# SQLiteSessionStore (in-memory / tmp)
# ---------------------------------------------------------------------------


@pytest.fixture
def tmp_db_path(tmp_path: Path) -> Path:
    """Temporary database file path."""
    return tmp_path / "test_chat.db"


@pytest.fixture
def sqlite_store(tmp_db_path: Path):
    """SQLiteSessionStore backed by a temp file."""
    from deeptutor.services.session.sqlite_store import SQLiteSessionStore

    return SQLiteSessionStore(db_path=tmp_db_path)


# ---------------------------------------------------------------------------
# Fake / stub capability
# ---------------------------------------------------------------------------


class _StubCapability(TurnCapability):
    """Capability that emits one content event and returns."""

    manifest = CapabilityManifest(
        name="stub",
        description="Stub for testing.",
        stages=["responding"],
    )

    async def run(self, context: UnifiedContext, stream: StreamBus) -> None:
        await stream.content("stub response", source=self.name)


@pytest.fixture
def stub_capability() -> _StubCapability:
    return _StubCapability()


# ---------------------------------------------------------------------------
# Fake LLM helpers
# ---------------------------------------------------------------------------


@pytest.fixture
def fake_llm_config() -> MagicMock:
    """MagicMock mimicking LLMConfig with common defaults."""
    cfg = MagicMock()
    cfg.model = "gpt-4o-mini"
    cfg.max_tokens = 4096
    cfg.temperature = 0.7
    cfg.api_key = "sk-test"
    cfg.api_base = "https://api.openai.com/v1"
    return cfg


@pytest.fixture(autouse=True)
def _legacy_first_publish(request, monkeypatch):
    """Book and knowledge-base tests written before the market keep "public means everyone".

    On the learning platform a first publication by a request user names
    nobody: people reach it by joining it from the market. Before the market,
    a book or knowledge base made public with no receivers chosen reached
    every account. The tests about other rules of books and knowledge bases
    (reading, references, withdrawal, health, listings) were written then
    and keep that outcome: such a publication stores no scope. Everything
    else — market publications (tests wrap them in ``scope.join_only()``,
    a test-only marker set here) and every other kind — follows the real
    rule, and tests
    marked ``first_publish_rule`` get the real rule for books and knowledge
    bases too.
    """
    if request.node.get_closest_marker("first_publish_rule"):
        return
    from contextlib import contextmanager
    from contextvars import ContextVar

    from deeptutor.publishing import scope

    real = scope.default_scope_on_publish
    market: ContextVar[bool] = ContextVar("test_join_only", default=False)

    @contextmanager
    def join_only(enabled: bool = True):
        token = market.set(bool(enabled))
        try:
            yield
        finally:
            market.reset(token)

    def legacy(kind: str, item_id: str) -> None:
        if kind in (scope.BOOK, scope.KNOWLEDGE_BASE) and not market.get():
            return
        real(kind, item_id)

    monkeypatch.setattr(scope, "join_only", join_only, raising=False)
    monkeypatch.setattr(scope, "default_scope_on_publish", legacy)


@pytest.fixture(autouse=True)
def _isolate_llm_config(request, monkeypatch):
    """Give every test the same resolved LLM config, and no cache to inherit.

    ``get_llm_config`` memoises into a module-level ``_LLM_CONFIG_CACHE``, so
    whichever test resolved first decided what every later test saw. Anything
    constructed at import-or-init time off that config — ``QuestionPipeline``
    is one — therefore passed only when some earlier test had already filled
    the cache: run the suite in a different order and it raised
    ``LLMConfigError`` instead. It also meant a developer with a model
    configured and CI without one were running different tests.

    Resolve to a fixed fake and clear the cache on both sides. Tests that
    exercise resolution itself patch ``resolve_llm_runtime_config`` again,
    which wins over this one.
    """
    from deeptutor.services.config.provider_runtime import ResolvedLLMConfig
    from deeptutor.services.llm import config as llm_config_module

    if "real_llm_resolver" in request.keywords:
        # Resolution is what this test is checking. Still clear the cache on
        # both sides so it neither inherits nor leaves one.
        llm_config_module._LLM_CONFIG_CACHE = None
        yield
        llm_config_module._LLM_CONFIG_CACHE = None
        return

    def _resolve(*_args, **_kwargs) -> ResolvedLLMConfig:
        return ResolvedLLMConfig(
            model="gpt-4o-mini",
            provider_name="openai",
            provider_mode="direct",
            binding="openai",
            api_key="sk-test",
            base_url="https://api.openai.com/v1",
            effective_url="https://api.openai.com/v1",
            context_window=128000,
        )

    monkeypatch.setattr(llm_config_module, "resolve_llm_runtime_config", _resolve)
    monkeypatch.setattr(llm_config_module, "_LLM_CONFIG_CACHE", None)
    yield
    llm_config_module._LLM_CONFIG_CACHE = None


@pytest.fixture(autouse=True)
def _isolate_application_container():
    """No test inherits the process-wide container another test built.

    ``get_application_container`` lazily builds once and keeps the result in a
    module global, so the first test to reach it chose the coordinator backend
    for every test after it. A run where that first test had redis settings in
    scope left every later ``start()`` raising "Turn coordination backend is
    unavailable" — including tests asserting on an entirely different error.
    """
    from deeptutor.app import container as container_module

    container_module._default_container = None
    yield
    container_module._default_container = None


@pytest.fixture(autouse=True)
def _auth_off_unless_a_test_turns_it_on(monkeypatch):
    """Tests start with sign-in off, as a fresh install has it.

    ``AUTH_ENABLED`` is read once from the developer's own
    ``data/user/settings/auth.json``; with sign-in on there, every test that
    calls an admin route without a token got 401 on that machine only (51 in
    ``test_knowledge_router.py``). A test that needs sign-in sets it itself,
    which overrides this.
    """
    from deeptutor.api.routers import auth as auth_router
    from deeptutor.services import auth as auth_service

    for module in (auth_service, auth_router):
        monkeypatch.setattr(module, "AUTH_ENABLED", False)
        monkeypatch.setattr(module, "POCKETBASE_ENABLED", False)


@pytest.fixture(autouse=True)
def _restore_process_env():
    """Undo environment a test left behind outside monkeypatch's reach.

    ``monkeypatch.setenv`` is restored for you; a production code path that
    assigns ``os.environ`` directly is not. ``runtime.launcher`` exports
    ``DEEPTUTOR_HOME`` that way to hand the runtime home to its children, so
    every launcher test left the variable pointing at its own ``tmp_path``.
    The directory is deleted at teardown but the variable is not, and each of
    the eight tests that shell out to ``sys.executable`` then ran against a
    home that no longer exists — creating default settings, and logging that
    it did onto the stdout the parent was trying to parse.
    """
    before = dict(os.environ)
    yield
    if os.environ != before:
        os.environ.clear()
        os.environ.update(before)


@pytest.fixture(autouse=True)
def _isolate_usage_ledger(monkeypatch, tmp_path):
    """Mocked model calls must never enter the developer's real usage totals."""
    from deeptutor.services.llm import usage_ledger

    monkeypatch.setattr(usage_ledger, "ledger_path", lambda: tmp_path / "usage.sqlite3")


@pytest.fixture(autouse=True)
def _isolate_kb_registry(monkeypatch, tmp_path):
    """The KB registry is one deployment-wide SQLite file; every test gets its own.

    Reference readers are process-global too: a test that registers one must
    not leak it into the next.
    """
    from deeptutor.knowledge import registry

    monkeypatch.setattr(registry, "DB_PATH_OVERRIDE", tmp_path / "kb_registry.sqlite3")
    monkeypatch.setattr(registry, "_readers", dict(registry._readers))
    # Builtin reader modules are imported once per process; reset the flag so
    # each test imports them into its own reader copy.
    monkeypatch.setattr(registry, "_builtin_readers_loaded", False)


@pytest.fixture(autouse=True)
def _isolate_book_registry(monkeypatch, tmp_path, _isolate_kb_registry):
    """Isolate the deployment-wide database and process-global book readers."""
    from deeptutor.book import registry

    monkeypatch.setattr(registry, "DB_PATH_OVERRIDE", tmp_path / "book_registry.sqlite3")
    monkeypatch.setattr(registry, "_readers", dict(registry._readers))
    monkeypatch.setattr(registry, "_builtin_readers_loaded", False)
    # Exercise the actual cached-module loader rather than preregistering a KB reader.
    monkeypatch.setattr(registry, "_reading_bindings", ContextVar("test_book_bindings", default=()))
    monkeypatch.setattr(registry, "active_books", ContextVar("test_active_books", default=frozenset()))


@pytest.fixture(autouse=True)
def _isolate_teaching_db(monkeypatch, tmp_path, _isolate_kb_registry, _isolate_book_registry):
    """Author templates live in one deployment-wide SQLite file; every test gets its own.

    Without this, any test that deletes an account (``handle_account_deleted``)
    or lists a learner's mastery paths would create ``data/system/teaching.sqlite3``
    in the developer's real tree.

    Plans B and D copy their reader tables per test, and a module registers on
    import only once per process, so the "mastery_template" readers are put
    back into each test's copies here — as the real process has them. (The
    real loaders also restore them on their own; ``test_teaching_reader_loading``
    proves that without this preregistration.)
    """
    from deeptutor.teaching import access
    from deeptutor.teaching import store as teaching_store

    monkeypatch.setattr(teaching_store, "DB_PATH_OVERRIDE", tmp_path / "teaching.sqlite3")
    access.register_kb_readers()
    access.register_book_readers()


@pytest.fixture(autouse=True)
def _disable_startup_market_migration(monkeypatch):
    """The app lifespan must not move the developer's real content into the market."""
    from deeptutor.catalog import migration

    monkeypatch.setattr(migration, "STARTUP_ENABLED", False)


@pytest.fixture(autouse=True)
def _disable_startup_kb_backfill(monkeypatch):
    """Running the real app lifespan in a test must not walk the developer's data/.

    The lifespan only calls ``run_startup_backfill``; with this switch off it
    returns at once. Tests that want a backfill call ``backfill_registry()``
    themselves, inside ``mu_isolated_root`` / ``partners_root``.
    """
    from deeptutor.knowledge import registry_backfill

    monkeypatch.setattr(registry_backfill, "STARTUP_BACKFILL_ENABLED", False)
