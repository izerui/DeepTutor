"""GET /api/settings/ui answers without a session, and with the account's own values in one."""

from __future__ import annotations

import json

import pytest

from deeptutor.api.routers import auth, settings


@pytest.mark.asyncio
async def test_a_signed_in_account_gets_its_own_language(mu_isolated_root, as_user, monkeypatch):
    alice = mu_isolated_root / "data" / "users" / "u_alice" / "user" / "settings" / "interface.json"
    alice.parent.mkdir(parents=True, exist_ok=True)
    alice.write_text(json.dumps({"language": "zh"}))
    from fastapi import Response

    with as_user("u_alice", role="user"):
        ui = await settings.get_ui_settings(Response(), personal=True)
    assert (ui["language"], ui["language_set"], ui["personal"]) == ("zh", True, True)

    # What first-run setup used to write is a default too.
    alice.write_text(json.dumps({"language": "en", "sidebar_description": "x"}))
    with as_user("u_alice", role="user"):
        assert (await settings.get_ui_settings(Response(), personal=True))["language_set"] is False
    alice.write_text(json.dumps({"language": "en", "response_language": "en", "sidebar_description": "x"}))
    with as_user("u_alice", role="user"):
        assert (await settings.get_ui_settings(Response(), personal=True))["language_set"] is True

    with as_user("u_bob", role="user"):
        ui = await settings.get_ui_settings(Response(), personal=True)
    # The default is reported as a default, never as Bob's choice.
    assert (ui["language"], ui["language_set"]) == ("en", False)


@pytest.mark.asyncio
async def test_recognize_session_neither_rejects_nor_guesses(monkeypatch):
    monkeypatch.setattr(auth, "AUTH_ENABLED", True)
    installed = []
    monkeypatch.setattr(auth, "_install_current_user", installed.append)
    monkeypatch.setattr(auth, "decode_token", lambda token: {"ok": "alice"}.get(token))

    assert await auth.recognize_session(None, None) is False
    assert await auth.recognize_session(None, "expired") is False
    assert installed == []
    assert await auth.recognize_session(None, "ok") is True
    assert installed == ["alice"]

    monkeypatch.setattr(auth, "AUTH_ENABLED", False)
    assert await auth.recognize_session(None, None) is True
    assert installed[-1] is None
