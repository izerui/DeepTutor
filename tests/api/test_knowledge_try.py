"""Trying a knowledge base shows what a question finds, and nothing one may not read."""

from __future__ import annotations

from types import SimpleNamespace

from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
import pytest

from deeptutor.api.routers import knowledge_try


@pytest.fixture
def client(monkeypatch, tmp_path):
    seen = {}

    def resolve(name):
        if name != "calculus":
            raise HTTPException(status_code=404, detail="Knowledge base not found.")
        return SimpleNamespace(base_dir=tmp_path, name="calculus")

    async def search(self, query, kb_name, rewrite=None, **_):
        seen.update(query=query, kb_name=kb_name, rewrite=rewrite)
        return seen.get("result")

    monkeypatch.setattr("deeptutor.multi_user.knowledge_access.resolve_for_rag", resolve)
    monkeypatch.setattr("deeptutor.services.rag.service.RAGService.search", search)
    app = FastAPI()
    app.include_router(knowledge_try.router, prefix="/api")
    return SimpleNamespace(http=TestClient(app), seen=seen)


def test_it_lists_the_passages_with_where_they_are(client):
    client.seen["result"] = {"content": "…", "sources": [
        {"title": "Limits.pdf", "page_label": "135", "evidence_text": "x" * 900, "content": "x", "score": 0.86},
        {"title": "Empty.pdf", "content": "  ", "score": ""},
    ]}
    body = client.http.post("/api/knowledge-bases/calculus/try", json={"query": " l'Hopital "}).json()
    assert body["problem"] is None
    assert [(hit["title"], hit["page"], len(hit["text"]), hit["score"]) for hit in body["hits"]] == [("Limits.pdf", "135", 600, 0.86)]
    # The question as typed: rewriting it would ask a chat model.
    assert client.seen["query"] == "l'Hopital" and client.seen["rewrite"] is False


def test_an_engine_that_merges_its_findings_still_shows_them(client):
    client.seen["result"] = {"content": "Merged text", "sources": []}
    assert client.http.post("/api/knowledge-bases/calculus/try", json={"query": "q"}).json()["hits"][0]["text"] == "Merged text"


def test_what_went_wrong_is_said(client):
    client.seen["result"] = {"answer": "Rebuild the index first.", "sources": [], "needs_reindex": True}
    assert client.http.post("/api/knowledge-bases/calculus/try", json={"query": "q"}).json() == {"hits": [], "problem": "Rebuild the index first."}


def test_one_cannot_try_what_one_cannot_read(client):
    assert client.http.post("/api/knowledge-bases/secret/try", json={"query": "q"}).status_code == 404
    assert client.http.post("/api/knowledge-bases/calculus/try", json={"query": "  "}).status_code == 422
