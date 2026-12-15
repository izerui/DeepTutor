"""Books for the showcase stage, built through the real BookEngine.

Run by showcase.mjs inside a throwaway stage (DEEPTUTOR_HOME points at it).
Only the steps that would call a model are replaced with fixed results:
ideation returns a fixed proposal, source exploration is skipped (the engine
already builds a spine from the proposal alone when it fails), and synthesis
returns a fixed spine. Everything else — the book's directory, its registry
identity, its status and chapters — is written by the engine as usual.

    python -B showcase_books.py <user_id> <username>
"""

from __future__ import annotations

import asyncio
import sys
from types import SimpleNamespace


def main() -> None:
    user_id, username = sys.argv[1], sys.argv[2]

    from deeptutor.book.agents.ideation_agent import IdeationAgent
    from deeptutor.book.agents.source_explorer import SourceExplorer
    from deeptutor.book.agents.spine_synthesizer import SpineSynthesizer
    from deeptutor.book.engine import get_book_engine
    from deeptutor.book.models import BookProposal, Chapter, Spine
    from deeptutor.multi_user.context import user_from_token_payload
    from deeptutor.multi_user.paths import user_context

    books = [
        ("线性代数：从几何看矩阵", "把矩阵当成对平面的变换来看，再回到计算。", ["向量与线性组合", "矩阵是一种变换", "行列式与面积", "特征值与特征向量"]),
        ("高数错题精讲：导数篇", "从最常错的导数题出发，先做题再看精讲。", ["复合函数求导漏链", "隐函数求导", "参数方程的二阶导"]),
    ]
    current = {"index": 0}

    async def ideation(self, *, ideation_context):  # noqa: ARG001
        title, description, chapters = books[current["index"]]
        return BookProposal(title=title, description=description, estimated_chapters=len(chapters))

    async def explore(self, **_):
        raise RuntimeError("showcase: no sources to explore")

    async def synthesize(self, *, book_id, proposal, exploration, on_round=None):  # noqa: ARG001
        _, _, chapters = books[current["index"]]
        return Spine(
            book_id=book_id,
            chapters=[Chapter(title=name, order=i, summary=f"{name}。", learning_objectives=[name]) for i, name in enumerate(chapters)],
        )

    IdeationAgent.process = ideation  # type: ignore[method-assign]
    SourceExplorer.explore = explore  # type: ignore[method-assign]
    SpineSynthesizer.synthesize = synthesize  # type: ignore[method-assign]

    user = user_from_token_payload(SimpleNamespace(user_id=user_id, username=username, role="admin"))

    async def build() -> None:
        engine = get_book_engine()
        for index, (title, _, _) in enumerate(books):
            current["index"] = index
            book, _ = await engine.create_book(user_intent=title, language="zh")
            await engine.confirm_proposal(book_id=book.id)
            print(f"BOOK {book.id} {title}")

    with user_context(user):
        asyncio.run(build())


if __name__ == "__main__":
    main()
