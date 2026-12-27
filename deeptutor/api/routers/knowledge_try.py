"""Try a knowledge base: which passages a question finds (prototype kb.html, 「试着查一下」).

The same retrieval the tutor uses, shown as it is — no answer is written, so
no chat model is involved.
"""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

router = APIRouter()

#: Enough of a passage to judge it by.
PASSAGE = 600


class TryBody(BaseModel):
    query: str = Field(min_length=1, max_length=500)


def _hit(source: dict[str, Any]) -> dict[str, Any]:
    score = source.get("score")
    return {
        "title": str(source.get("title") or source.get("source") or ""),
        "page": str(source.get("page_label") or source.get("page") or ""),
        "text": str(source.get("evidence_text") or source.get("content") or "").strip()[:PASSAGE],
        "score": float(score) if isinstance(score, (int, float)) else None,
    }


@router.post("/knowledge-bases/{kb_name}/try")
async def try_knowledge_base(kb_name: str, body: TryBody) -> dict[str, Any]:
    from deeptutor.multi_user.knowledge_access import resolve_for_rag
    from deeptutor.services.rag.service import RAGService

    query = body.query.strip()
    if not query:
        raise HTTPException(status_code=422, detail="Write what to look up.")
    resource = resolve_for_rag(kb_name)
    if resource is None:
        raise HTTPException(status_code=404, detail="Knowledge base not found.")
    result = await RAGService(kb_base_dir=str(resource.base_dir)).search(
        query=query, kb_name=resource.name, rewrite=False)
    if result.get("error_type") or result.get("needs_reindex"):
        # The engine's own words name what to do (a model to set, an index to rebuild).
        return {"hits": [], "problem": str(result.get("answer") or result.get("content") or "The lookup failed.")}
    hits = [hit for hit in map(_hit, result.get("sources") or []) if hit["text"]]
    # Graph engines answer with one merged text instead of passages.
    merged = str(result.get("content") or "").strip()
    return {"hits": hits or ([{"title": "", "page": "", "text": merged[:PASSAGE * 4], "score": None}] if merged else []),
            "problem": None}
