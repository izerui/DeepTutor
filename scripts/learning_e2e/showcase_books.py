"""Books for the showcase stage, built through the real BookEngine.

Run by showcase.mjs inside a throwaway stage (DEEPTUTOR_HOME points at it).
Only the steps that would call a model are replaced with fixed results:
ideation returns a fixed proposal, source exploration returns an empty report
(a book planned from a topic alone), and synthesis
returns a fixed spine. The first book is then confirmed and compiled: pages
are planned by the planner's own rule-based mode with text blocks only, and a
text block's body is fixed instead of written by a model. Everything else —
the book's directory, its registry identity, its status, chapters and pages —
is written by the engine as usual.

    python -B showcase_books.py <user_id> <username>
"""

from __future__ import annotations

import asyncio
import sys
from types import SimpleNamespace


def main() -> None:
    user_id, username = sys.argv[1], sys.argv[2]

    from deeptutor.book.agents.ideation_agent import IdeationAgent
    from deeptutor.book.agents.page_planner import SectionArchitect
    from deeptutor.book.agents.page_planner import _build_block as build_block
    from deeptutor.book import compiler as book_compiler
    import os
    import shutil
    import subprocess
    import tempfile
    from pathlib import Path

    from deeptutor.book.blocks.animation import AnimationGenerator
    from deeptutor.book.blocks.figure import FigureGenerator
    from deeptutor.book.media import media_url, publish_file
    from deeptutor.book.storage import get_book_storage
    from deeptutor.book.blocks.interactive import InteractiveGenerator
    from deeptutor.book.blocks.quiz import QuizGenerator
    from deeptutor.book.blocks.section import SectionGenerator
    from deeptutor.book.blocks.text import TextGenerator
    from deeptutor.book.models import BlockType
    from deeptutor.book.agents.source_explorer import SourceExplorer
    from deeptutor.book.agents.spine_synthesizer import SpineSynthesizer
    from deeptutor.book.engine import get_book_engine
    from deeptutor.book.models import BookProposal, Chapter, ExplorationReport, Spine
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
        # No sources to read: an empty report, as a book planned from a topic alone.
        return ExplorationReport()

    async def synthesize(self, *, book_id, proposal, exploration, on_round=None):  # noqa: ARG001
        _, _, chapters = books[current["index"]]
        return Spine(
            book_id=book_id,
            chapters=[Chapter(title=name, order=i, summary=f"{name}。", learning_objectives=[name]) for i, name in enumerate(chapters)],
        )

    # Pages are laid out by the planner's rule-based templates; prose,
    # quizzes, figures, interactives and animations are kept (all get fixed
    # content below; the animation is a short clip made by ffmpeg, so it is
    # only added when ffmpeg is installed).
    # The stage runs with a bare PATH; look where package managers put ffmpeg too.
    ffmpeg = shutil.which("ffmpeg", path=f"{os.environ.get('PATH', '')}:/opt/homebrew/bin:/usr/local/bin")
    rule_plan = SectionArchitect.plan_blocks
    prose = {BlockType.SECTION, BlockType.TEXT, BlockType.QUIZ, BlockType.FIGURE, BlockType.INTERACTIVE, BlockType.ANIMATION}

    def plan_prose(self, chapter, *, depth=None, allowed=None):
        blocks = [block for block in rule_plan(self, chapter, depth=depth, allowed=allowed) if block.type in prose]
        # Every chapter ends with a quiz, as the prototype's chapters do.
        # And one hands-on part, as the prototype's "拖一拖：矩阵的四个数".
        if not any(block.type == BlockType.INTERACTIVE for block in blocks):
            blocks.append(build_block(BlockType.INTERACTIVE, {}, chapter, depth=depth))
        # And one animated explanation, as the prototype's "动画 3-1".
        if not ffmpeg:
            blocks = [block for block in blocks if block.type != BlockType.ANIMATION]
        elif not any(block.type == BlockType.ANIMATION for block in blocks):
            blocks.append(build_block(BlockType.ANIMATION, {}, chapter, depth=depth))
        if not any(block.type == BlockType.QUIZ for block in blocks):
            blocks.append(build_block(BlockType.QUIZ, {"num_questions": 2}, chapter, depth=depth))
        return blocks

    async def plan(self, chapter, *, exploration=None, language="en", depth=None, allowed=None):  # noqa: ARG001
        return plan_prose(self, chapter, depth=depth, allowed=allowed)

    async def write_text(self, ctx):
        body = f"{ctx.chapter.title}：先用一个例子讲清楚，再留一道小题自己试试。"
        return {"format": "markdown", "body": body, "role": "explanation"}, [], {"used_rag": False}

    async def write_section(self, ctx):
        title = ctx.chapter.title
        return {
            "format": "section",
            "intro": f"这一节讲「{title}」。先看它在整本书里的位置，再一步步展开。",
            "subsections": [
                {"heading": f"{title}是什么", "role": "core", "focus": title, "body": f"从一个具体的例子出发，看「{title}」到底在做什么。", "target_words": 300},
                {"heading": "常见的误解", "role": "core", "focus": title, "body": "初学时最容易把它和相近的概念混在一起，这里把区别讲清楚。", "target_words": 300},
            ],
            "key_takeaway": f"记住「{title}」的核心想法，下一节会用到。",
            "focus": title,
            "role": "introduction",
        }, [], {"used_rag": False}

    async def write_quiz(self, ctx):
        title = ctx.chapter.title
        questions = [
            {
                "question_id": f"{ctx.block.id}_q1", "question": f"下面哪一项最能说明「{title}」的核心想法？",
                "question_type": "choice", "options": {"A": "只看计算步骤", "B": "先看它在做什么，再算", "C": "背下公式就够了"},
                "correct_answer": "B", "explanation": "先理解它在做什么，计算才不会出错。", "difficulty": "easy", "concentration": title,
            },
            {
                "question_id": f"{ctx.block.id}_q2", "question": f"用一句话说说「{title}」和上一章的联系。",
                "question_type": "written", "options": {}, "correct_answer": "言之有理即可。",
                "explanation": "这一题没有唯一答案，重在把两章连起来。", "difficulty": "medium", "concentration": title,
            },
        ]
        return {"questions": questions, "topic": title}, [], {"used_rag": False}

    async def bridge(*, chapter_title, previous_block_summary, next_block_hint, language):  # noqa: ARG001
        return "读完上面这一段，接着往下看。"

    async def draw_figure(self, ctx):
        # A unit square sheared into a parallelogram, as the prototype's figure 3-1.
        svg = (
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 160" width="320" height="160">'
            '<g stroke="#C9C2B4" stroke-width="1" fill="none">'
            '<path d="M20 20v120M60 20v120M100 20v120M20 20h80M20 60h80M20 100h80M20 140h80"/>'
            '<path d="M180 140l40-120M220 140l40-120M260 140l40-120M180 140h120M193 100h120M207 60h120"/></g>'
            '<rect x="20" y="100" width="40" height="40" fill="#CFE6D4" stroke="#2E7D4F" stroke-width="2"/>'
            '<path d="M180 140h40l14-40h-40z" fill="#CFE6D4" stroke="#2E7D4F" stroke-width="2"/>'
            '<path d="M120 80q20-14 40 0" stroke="#8A8378" fill="none"/></svg>'
        )
        return {
            "render_type": "svg", "code": {"language": "svg", "content": svg},
            "description": f"「{ctx.chapter.title}」：单位正方形经过剪切变换成为平行四边形，面积不变。",
            "chart_type": "",
        }, [], {"review_changed": False, "review_notes": ""}

    async def build_interactive(self, ctx):
        html = """<!doctype html><html><body style="margin:0;font:14px system-ui;color:#3C3A35;background:transparent">
<div style="display:flex;gap:16px;align-items:center;padding:12px">
<svg id="v" viewBox="-60 -60 120 120" width="220" height="220"></svg>
<div><p style="margin:0 0 8px">拖动矩阵的四个数，看单位正方形怎么变。</p>
<label>a <input id="a" type="range" min="-2" max="2" step="0.5" value="1"></label><br>
<label>b <input id="b" type="range" min="-2" max="2" step="0.5" value="1"></label><br>
<label>c <input id="c" type="range" min="-2" max="2" step="0.5" value="0"></label><br>
<label>d <input id="d" type="range" min="-2" max="2" step="0.5" value="1"></label></div></div>
<script>
const v=document.getElementById('v');const g=id=>+document.getElementById(id).value;
function draw(){const a=g('a'),b=g('b'),c=g('c'),d=g('d'),s=20;
const pts=[[0,0],[a,c],[a+b,c+d],[b,d]].map(([x,y])=>`${x*s},${-y*s}`).join(' ');
v.innerHTML='<path d="M-60 0H60M0 -60V60" stroke="#C9C2B4"/><polygon points="'+pts+'" fill="#CFE6D4" stroke="#2E7D4F" stroke-width="2"/>';}
document.querySelectorAll('input').forEach(i=>i.oninput=draw);draw();
</script></body></html>"""
        return {
            "render_type": "html", "code": {"language": "html", "content": html},
            "description": f"拖一拖：矩阵的四个数如何把单位正方形变成平行四边形（{ctx.chapter.title}）。", "chart_type": "",
        }, [], {"review_changed": False, "review_notes": ""}

    async def render_animation(self, ctx):
        # A six-second clip: a green square on the page's soft ground.
        with tempfile.TemporaryDirectory() as tmp:
            clip = Path(tmp) / "clip.mp4"
            subprocess.run(
                [ffmpeg, "-loglevel", "error", "-y", "-f", "lavfi", "-i", "color=c=0xF8F6F4:s=640x360:d=6",
                 "-vf", "drawbox=x='120+t*40':y=140:w=80:h=80:color=0x2E7D4F:t=fill",
                 "-pix_fmt", "yuv420p", str(clip)],
                check=True,
            )
            publish_file(ctx.storage or get_book_storage(), ctx.book_id, ctx.block.id, clip, "clip.mp4")
        url = media_url(ctx.book_id, ctx.page.id, ctx.block.id, "clip.mp4")
        title = ctx.chapter.title
        return {
            "render_type": "video",
            "artifacts": [{"type": "video", "url": url, "filename": "clip.mp4", "content_type": "video/mp4"}],
            "video_url": url, "filename": "clip.mp4", "media": ["clip.mp4"],
            "summary": f"动画：「{title}」里正方形怎样一步步变成平行四边形。",
            "key_points": ["底边不动，上边整体向右推", "推得越远，平行四边形越斜", "高和底都没变，所以面积不变"],
            "description": title,
        }, [], {"retry_attempts": 0, "quality": "low", "visual_review": None}

    AnimationGenerator._generate = render_animation  # type: ignore[method-assign]
    QuizGenerator._generate = write_quiz  # type: ignore[method-assign]
    InteractiveGenerator._generate = build_interactive  # type: ignore[method-assign]
    FigureGenerator._generate = draw_figure  # type: ignore[method-assign]
    # The short transition between two blocks is also model-written.
    book_compiler.generate_bridge_text = bridge
    IdeationAgent.process = ideation  # type: ignore[method-assign]
    SectionArchitect.plan_blocks = plan_prose  # type: ignore[method-assign]
    SectionArchitect.plan_blocks_async = plan  # type: ignore[method-assign]
    TextGenerator._generate = write_text  # type: ignore[method-assign]
    SectionGenerator._generate = write_section  # type: ignore[method-assign]
    SourceExplorer.explore = explore  # type: ignore[method-assign]
    SpineSynthesizer.synthesize = synthesize  # type: ignore[method-assign]

    user = user_from_token_payload(SimpleNamespace(user_id=user_id, username=username, role="admin"))

    async def build() -> None:
        engine = get_book_engine()
        for index, (title, _, _) in enumerate(books):
            current["index"] = index
            book, _ = await engine.create_book(user_intent=title, language="zh")
            await engine.confirm_proposal(book_id=book.id)
            if index == 0:
                pages = await engine.confirm_spine(book_id=book.id, auto_compile=False)
                for page in pages:
                    await engine.compile_page(book_id=book.id, page_id=page.id)
            print(f"BOOK {book.id} {title}")

    with user_context(user):
        asyncio.run(build())


if __name__ == "__main__":
    main()
