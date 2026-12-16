"""Practice must preserve source evidence while imports/reviews are retry safe."""

import asyncio
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import io
import json
import sqlite3

from fastapi import FastAPI
from fastapi.testclient import TestClient
from openpyxl import Workbook
import pytest

from deeptutor.api.routers import practice, question_notebook
from deeptutor.core.assessment import ASSESSMENT_SOURCES
from deeptutor.services.practice.importing import normalize_question, preview
from deeptutor.services.practice.scheduler import DAY, day_bounds, schedule
from deeptutor.services.practice.storage import PracticeStore, ReviewConflict
from deeptutor.services.session.sqlite_store import SQLiteSessionStore


@pytest.fixture
def bank(tmp_path, monkeypatch):
    store = SQLiteSessionStore(tmp_path / "practice.db")
    for module in (practice, question_notebook):
        monkeypatch.setattr(module, "get_sqlite_session_store", lambda: store)
    app = FastAPI()
    app.include_router(question_notebook.router, prefix="/bank")
    app.include_router(practice.router, prefix="/practice")
    with TestClient(app) as client:
        yield store, PracticeStore(store.db_path), client


def seed(store, **changes):
    async def run():
        await store.ensure_notebook_session("lesson", "Lesson")
        item = {
            "question_id": "q1",
            "question": "2 + 2?",
            "question_type": "single_choice",
            "options": {"A": "3", "B": "4"},
            "correct_answer": "B",
            "user_answer": "A",
            "is_correct": False,
            **changes,
        }
        await store.upsert_notebook_entries("lesson", [item])
        return await store.find_notebook_entry("lesson", item["question_id"])

    return asyncio.run(run())


@pytest.mark.parametrize("source", sorted(ASSESSMENT_SOURCES))
def test_every_producer_enrolls_mistakes_once(bank, source):
    store, repo, _ = bank
    entry = seed(store, source=source)
    first = repo.state(entry["id"])
    assert first["due_at"] == entry["created_at"] + DAY
    repo.review(entry["id"], "first_review", first["version"], "good", "B")
    reviewed = repo.state(entry["id"])
    seed(store, source=source)  # idempotent source re-save cannot reset the schedule
    assert repo.state(entry["id"]) == reviewed


def test_ungraded_imports_are_not_mistakes_and_review_preserves_original(bank):
    store, repo, client = bank
    entry = seed(store, result="ungraded")
    assert repo.overview("UTC")["mistakes"] == 0
    payload = {"request_id": "submission_00000001", "version": 0, "rating": "again", "answer": "A"}
    assert client.post(f"/practice/questions/{entry['id']}/review", json=payload).status_code == 200
    assert repo.overview("UTC")["mistakes"] == 1
    original = asyncio.run(store.get_notebook_entry(entry["id"]))
    for field in ("user_answer", "result", "is_correct", "correct_answer", "created_at"):
        assert original[field] == entry[field]
    assert client.get("/bank/entries?mistakes_only=true").json()["total"] == 1


def test_duplicate_review_and_two_tabs_cannot_advance_twice(bank):
    store, repo, _ = bank
    entry = seed(store)
    args = (entry["id"], "same_request", 0, "good", "B")
    with ThreadPoolExecutor(max_workers=2) as executor:
        results = list(executor.map(lambda _: repo.review(*args), range(2)))
    assert results[0] == results[1]
    assert repo.state(entry["id"])["review_count"] == 1
    with pytest.raises(ReviewConflict):
        repo.review(entry["id"], "other_request", 0, "easy", "B")
    with pytest.raises(ReviewConflict):
        repo.review(entry["id"], "same_request", 0, "again", "A")


def test_mastering_a_mistake_in_practice_resolves_it_everywhere(bank, monkeypatch):
    """A mistake reviewed to "mastered" must stop counting as a weak spot on
    the course page; practising it again reopens it."""
    from deeptutor.services import courses_state

    store, repo, client = bank
    entry = seed(store)
    monkeypatch.setattr("deeptutor.services.session.get_sqlite_session_store", lambda: store)
    state = lambda: asyncio.run(courses_state._question_bank_state({"lesson"}))
    assert state()["wrong"] == 1
    assert client.get("/practice/summary").json()["open_mistakes"] == 1
    assert client.get("/practice/summary").json()["due"] == 0

    repo.review(entry["id"], "review_good", 0, "good", "B")
    reviewed = asyncio.run(store.get_notebook_entry(entry["id"]))
    assert reviewed["resolved"] is True or reviewed["resolved"] == 1
    # The original evidence is preserved; only the open-mistake flag moved.
    assert reviewed["is_correct"] == entry["is_correct"]
    assert state()["wrong"] == 0
    # The mistakes book still remembers it was once wrong.
    assert repo.overview("UTC")["mistakes"] == 1
    assert client.get("/practice/summary").json()["open_mistakes"] == 0

    repo.review(entry["id"], "review_again", repo.state(entry["id"])["version"], "again", "A")
    assert state()["wrong"] == 1
    assert client.get("/practice/summary").json()["open_mistakes"] == 1


@pytest.mark.parametrize("source", ["mastery_path", "book"])
def test_practice_review_of_a_linked_question_reaches_its_mastery_path(
    bank, monkeypatch, tmp_path, source
):
    """One student model: practising a question that belongs to a mastery
    objective is review evidence for that objective, recorded once."""
    from deeptutor.learning.models import (
        KnowledgePoint,
        KnowledgeType,
        LearningModule,
        LearningProgress,
    )
    from deeptutor.learning.storage import LearningStore

    store, _, client = bank
    learning = LearningStore(root=tmp_path / "learning")
    learning.save(
        LearningProgress(
            book_id="path-1",
            modules=[
                LearningModule(
                    id="m1",
                    name="M",
                    order=0,
                    knowledge_points=[
                        KnowledgePoint(id="kp-1", name="KP", type=KnowledgeType.MEMORY, module_id="m1")
                    ],
                )
            ],
            knowledge_types={"kp-1": KnowledgeType.MEMORY},
        )
    )
    monkeypatch.setattr("deeptutor.learning.assessment._get_learning_store", lambda: learning)
    monkeypatch.setattr("deeptutor.services.session.get_sqlite_session_store", lambda: store)
    entry = seed(store, source=source, mastery_path_id="path-1", knowledge_point_id="kp-1")
    other = seed(store, question_id="q2")  # an unlinked question changes nothing

    def review(entry_id, request_id, rating, answer, version=0, **extra):
        response = client.post(
            f"/practice/questions/{entry_id}/review",
            json={"request_id": request_id, "version": version, "rating": rating,
                  "answer": answer, **extra},
        )
        assert response.status_code == 200, response.text
        return response.json()

    review(other["id"], "submission_unlinked0", "good", "B")
    assert learning.load("path-1").learning_evidence == []

    first = review(entry["id"], "submission_linked001", "good", "B")
    review(entry["id"], "submission_linked001", "good", "B")  # retried request
    evidence = learning.load("path-1").learning_evidence
    assert [(e.knowledge_point_id, e.result, e.assessment_type) for e in evidence] == [
        ("kp-1", "correct", "review")
    ]
    assert "kp-1" in learning.load("path-1").repetition_states

    # "I have mastered this" without checking an answer is not evidence.
    review(entry["id"], "submission_selfrep01", "good", "", version=first["version"], self_report=True)
    assert len(learning.load("path-1").learning_evidence) == 1
    # Original answer is untouched by practice.
    assert asyncio.run(store.get_notebook_entry(entry["id"]))["user_answer"] == "A"


def test_course_state_counts_practice_reviews_due_in_the_course(bank, monkeypatch):
    from deeptutor.services import courses_state

    store, repo, _ = bank
    entry = seed(store)
    monkeypatch.setattr("deeptutor.services.session.get_sqlite_session_store", lambda: store)
    state = lambda: asyncio.run(courses_state._question_bank_state({"lesson"}))
    assert state()["due"] == 0  # first due a day after the mistake
    with sqlite3.connect(store.db_path) as conn:
        conn.execute("UPDATE practice_review_state SET due_at=1 WHERE entry_id=?", (entry["id"],))
    assert state()["due"] == 1


def test_course_week_counts_study_time_and_answers_in_the_course(bank, monkeypatch):
    import time as clock

    from deeptutor.learning.models import LearningProgress, QuizAttempt
    from deeptutor.services import courses_state

    store, repo, _ = bank
    entry = seed(store)
    repo.review(entry["id"], "week_review_1", repo.state(entry["id"])["version"], "good", "B")
    now = clock.time()
    with sqlite3.connect(store.db_path) as conn:
        for turn_id, session_id, start, seconds in (
            ("t1", "lesson", now - 3600, 600),  # 10 min in the course
            ("t2", "lesson", now - 1800, 4 * 3600),  # idle tab: capped at 30 min
            ("t3", "lesson", now - 8 * 86400, 600),  # older than a week
            ("t4", "path-session", now - 600, 300),  # the course path's own chat: 5 min
        ):
            conn.execute(
                "INSERT OR IGNORE INTO sessions(id, title, created_at, updated_at) VALUES (?, '', ?, ?)",
                (session_id, start, start),
            )
            conn.execute(
                "INSERT INTO turns(id, session_id, status, created_at, updated_at, finished_at)"
                " VALUES (?, ?, 'completed', ?, ?, ?)",
                (turn_id, session_id, start, start + seconds, start + seconds),
            )
    monkeypatch.setattr("deeptutor.services.session.get_sqlite_session_store", lambda: store)
    progress = LearningProgress(book_id="p1")
    progress.quiz_attempts = [
        QuizAttempt(question_id="a", knowledge_point_id="k", is_correct=True, timestamp=now - 60),
        QuizAttempt(question_id="b", knowledge_point_id="k", is_correct=False, timestamp=now - 9 * 86400),
        QuizAttempt(
            question_id="c", knowledge_point_id="k", is_correct=True, timestamp=now - 60, voided=True
        ),
    ]
    loaded = {"p1": {"progress": progress, "session_ids": ["path-session"]}}

    week = asyncio.run(courses_state._week_state("", {"lesson"}, loaded, now))

    assert week["scope"] == "course"
    assert week["study_minutes"] == 45
    assert week["practice_reviews"] == 1 and week["mastery_answers"] == 1
    assert week["answers"] == 2


def test_server_rejects_incorrect_answer_with_success_rating(bank):
    store, repo, client = bank
    entry = seed(store)
    response = client.post(
        f"/practice/questions/{entry['id']}/review",
        json={"request_id": "submission_00000001", "version": 0, "rating": "good", "answer": "A"},
    )
    assert response.status_code == 422
    assert repo.state(entry["id"])["review_count"] == 0


@pytest.mark.parametrize("kind", ["concept", "true_false"])
def test_true_false_checks_and_reviews_use_the_reference_answer(bank, kind):
    store, repo, client = bank
    entry = seed(store, question_type=kind, options={}, correct_answer="false", result="ungraded")
    endpoint = f"/practice/questions/{entry['id']}"
    assert client.post(endpoint + "/check", json={"answer": "错误"}).json() == {"correct": True}
    assert client.post(endpoint + "/check", json={"answer": "true"}).json() == {"correct": False}
    rejected = client.post(
        endpoint + "/review",
        json={
            "request_id": "wrong_true_false",
            "version": 0,
            "rating": "good",
            "answer": "true",
        },
    )
    assert rejected.status_code == 422
    assert repo.state(entry["id"])["review_count"] == 0
    payload = {"request_id": "right_true_false", "version": 0, "rating": "good", "answer": "false"}
    saved = client.post(endpoint + "/review", json=payload)
    assert saved.status_code == 200 and saved.json()["correct"] is True
    assert client.post(endpoint + "/review", json=payload).json() == saved.json()
    assert repo.state(entry["id"])["review_count"] == 1
    original = asyncio.run(store.get_notebook_entry(entry["id"]))
    for field in ("user_answer", "result", "is_correct", "correct_answer"):
        assert original[field] == entry[field]


def test_source_key_change_invalidates_open_question(bank):
    store, repo, _ = bank
    entry = seed(store)
    seed(store, correct_answer="A")
    with pytest.raises(ReviewConflict):
        repo.review(entry["id"], "stale", 0, "good", "A")


def test_timezone_due_order_resolved_and_empty_course_scope(bank):
    store, repo, client = bank
    old = seed(store)
    new = seed(store, question_id="q2")
    with repo.connect() as conn:
        conn.execute("UPDATE practice_review_state SET due_at=100 WHERE entry_id=?", (old["id"],))
        conn.execute("UPDATE practice_review_state SET due_at=200 WHERE entry_id=?", (new["id"],))
    assert repo.queue("Asia/Shanghai", now=DAY) == [old["id"], new["id"]]
    assert repo.queue("UTC", session_ids=[], now=DAY) == []
    asyncio.run(store.update_notebook_entry(old["id"], {"resolved": True}))
    assert repo.queue("UTC", now=DAY) == [new["id"]]
    assert repo.overview("UTC", now=DAY)["mistakes"] == 2
    with repo.connect() as conn:
        conn.execute("UPDATE sessions SET deleted_at=1 WHERE id='lesson'")
    assert repo.overview("UTC", now=DAY)["total"] == 0
    assert repo.queue("UTC", now=DAY) == []
    assert client.get(f"/practice/questions/{old['id']}").status_code == 404
    assert (
        client.post(f"/practice/questions/{old['id']}/check", json={"answer": "B"}).status_code
        == 404
    )


def test_first_mistake_timestamp_follows_first_failed_practice(bank):
    store, repo, _ = bank
    entry = seed(store, result="ungraded")
    repo.review(entry["id"], "correct_first", 0, "good", "B", now=100)
    repo.review(entry["id"], "wrong_later", 1, "again", "A", now=200)
    assert repo.state(entry["id"])["first_wrong_at"] == 200


def test_source_mistake_after_success_uses_the_actual_wrong_date(bank):
    store, repo, _ = bank
    entry = seed(store, result="ungraded")
    repo.review(entry["id"], "initial-success", 0, "good", "B", now=100)
    with repo.connect() as conn:
        conn.execute(
            "UPDATE notebook_entries SET result='incorrect', is_correct=0, updated_at=200 WHERE id=?",
            (entry["id"],),
        )
    assert repo.state(entry["id"])["first_wrong_at"] == 200


def test_oversized_spreadsheet_dimensions_and_csv_cells_are_rejected(bank):
    _, _, client = bank
    book = Workbook()
    book.active.cell(row=1, column=1000, value="question")
    output = io.BytesIO()
    book.save(output)
    book.close()
    for name, data in [
        ("wide.xlsx", output.getvalue()),
        ("large.csv", b"question,answer\n" + b"a" * 200000 + b",yes\n"),
    ]:
        response = client.post("/practice/import/preview", files={"file": (name, data)})
        assert response.status_code == 422


def test_import_preview_commit_retries_dedup_tags_and_no_source_overwrite(bank):
    store, repo, client = bank
    data = "题目,题型,A,B,答案,标签\n2+2=?,单选题,3,4,B,数学\n".encode()
    result = client.post(
        "/practice/import/preview", files={"file": ("questions.csv", data)}, data={"target": "bank"}
    ).json()
    assert result["valid"] == 1 and result["token"]
    assert repo.overview("UTC")["total"] == 0  # preview does not alter the bank
    commit = client.post("/practice/import/commit", json={"token": result["token"]})
    assert commit.json() == {"created": 1, "duplicates": 0, "total": 1}
    assert (
        client.post("/practice/import/commit", json={"token": result["token"]}).json()
        == commit.json()
    )
    questions = [
        normalize_question({"question": "2+2=?", "A": "3", "B": "4", "answer": "B", "tags": "复习"})
    ]
    again = repo.commit_import(repo.stage_import("again.json", "mistakes", questions))
    assert again["duplicates"] == 1
    listing = asyncio.run(store.list_notebook_entries())
    assert listing["total"] == 1
    entry = listing["items"][0]
    assert entry["result"] == "ungraded"
    assert {category["name"] for category in entry["categories"]} == {"数学", "复习"}
    assert repo.overview("UTC")["mistakes"] == 1


def test_invalid_row_blocks_entire_import_and_reports_line(bank):
    _, repo, client = bank
    result = client.post(
        "/practice/import/preview",
        files={"file": ("file.csv", b"question,answer\ngood,yes\nbad,\n")},
    ).json()
    assert result["token"] is None
    assert result["errors"][0]["row"] == 3
    assert result["valid"] == 1
    assert repo.overview("UTC")["total"] == 0


def test_template_round_trips_and_formulas_are_rejected(bank):
    _, _, client = bank
    for format in ("csv", "xlsx"):
        data = client.get(f"/practice/import/template?format={format}").content
        assert len(preview(data, f"template.{format}")["questions"]) == 4
    book = Workbook()
    book.active.append(["question", "answer"])
    book.active.append(["=1+1", "2"])
    file = io.BytesIO()
    book.save(file)
    with pytest.raises(ValueError, match="formulas"):
        preview(file.getvalue(), "formulas.xlsx")


def test_multi_select_text_and_json_validation():
    row = normalize_question(
        {"题干": "Primes?", "题型": "多选题", "options": ["2", "3", "4"], "答案": "AB"}
    )
    assert row["correct_answer"] == "A,B"
    assert preview(json.dumps([row]).encode(), "q.json")["questions"][0]["question"] == "Primes?"
    with pytest.raises(ValueError, match="500"):
        preview(json.dumps([row] * 501).encode(), "many.json")


def test_additive_migration_is_idempotent(bank):
    store, repo, _ = bank
    entry = seed(store)
    with repo.connect() as conn:
        for trigger in (
            "practice_capture_insert",
            "practice_capture_update",
            "practice_invalidate_question",
        ):
            conn.execute(f"DROP TRIGGER {trigger}")
        conn.execute("DROP TABLE practice_review_state")
    upgraded = SQLiteSessionStore(store.db_path)
    state = repo.state(entry["id"])
    assert state["first_wrong_at"] == entry["created_at"]
    restored = asyncio.run(upgraded.get_notebook_entry(entry["id"]))
    assert {k: v for k, v in restored.items() if k not in {"practice", "categories"}} == entry
    SQLiteSessionStore(store.db_path)
    assert repo.state(entry["id"]) == state
    asyncio.run(upgraded.delete_notebook_entry(entry["id"]))
    with repo.connect() as conn:
        assert conn.execute("SELECT COUNT(*) FROM practice_review_state").fetchone()[0] == 0


def test_import_transaction_rolls_back(bank):
    _, repo, _ = bank
    token = repo.stage_import(
        "q.json", "bank", [normalize_question({"question": "Q", "answer": "A"})]
    )
    with repo.connect() as conn:
        conn.execute(
            "CREATE TRIGGER reject_import BEFORE INSERT ON notebook_entries BEGIN SELECT RAISE(ABORT, 'unavailable'); END"
        )
    with pytest.raises(sqlite3.IntegrityError):
        repo.commit_import(token)
    assert repo.overview("UTC")["total"] == 0
    with repo.connect() as conn:
        conn.execute("DROP TRIGGER reject_import")
    assert repo.commit_import(token)["created"] == 1


def test_daily_scheduler_and_dst():
    now = datetime(2026, 3, 8, 12, tzinfo=timezone.utc).timestamp()
    start, end = day_bounds("America/New_York", now)
    assert end - start == 23 * 3600
    with pytest.raises(ValueError):
        day_bounds("not/a-zone", now)
    good = schedule({}, "good", now)
    better = schedule(good, "good", good["due_at"])
    again = schedule(better, "again", better["due_at"])
    assert good["interval_days"] < better["interval_days"]
    assert 0 < again["interval_days"] < 1
    assert again["lapses"] == 1 and again["review_count"] == 3
    assert schedule({}, "easy", now)["due_at"] > good["due_at"]
    hard = schedule(better, "hard", now)
    assert (
        schedule(hard, "good", now)["interval_days"] >= schedule(hard, "hard", now)["interval_days"]
    )


def test_malformed_files_are_validation_errors(bank):
    _, _, client = bank
    for filename, data in [
        ("broken.xlsx", b"not a workbook"),
        ("broken.json", b"{"),
        ("old.xls", b"old format"),
    ]:
        response = client.post("/practice/import/preview", files={"file": (filename, data)})
        assert response.status_code == 422


def test_import_receipts_and_questions_are_isolated_between_stores(bank, tmp_path):
    _, repo, _ = bank
    token = repo.stage_import(
        "q.json", "bank", [normalize_question({"question": "Q", "answer": "A"})]
    )
    other = SQLiteSessionStore(tmp_path / "other-user.db")
    other_repo = PracticeStore(other.db_path)
    with pytest.raises(LookupError):
        other_repo.commit_import(token)
    repo.commit_import(token)
    assert other_repo.overview("UTC")["total"] == 0
    with pytest.raises(LookupError):
        other_repo.review(1, "other-user-attempt", 0, "again", "")


def test_course_imports_keep_their_course_and_file_provenance(bank, monkeypatch):
    from types import SimpleNamespace

    monkeypatch.setattr(
        "deeptutor.services.courses.get_course_service", lambda: SimpleNamespace(get=lambda _: {})
    )
    store, repo, client = bank
    question = normalize_question({"question": "Q", "answer": "A"})
    repo.commit_import(repo.stage_import("lesson.csv", "mistakes", [question], "course-a"))
    listing = asyncio.run(store.list_notebook_entries())
    assert listing["total"] == 1
    item = listing["items"][0]
    assert item["session_id"] == ""
    assert item["origin_type"] == "external_import"
    assert item["origin_ref"] == "practice-import"
    assert item["material_id"].startswith("import:")
    assert repo.overview("UTC")["mistakes"] == 1
    # Import provenance must not manufacture a conversation, but a file
    # imported from a course belongs to that course and to no other.
    assert asyncio.run(store.list_sessions()) == []
    assert item["course_id"] == "course-a"
    assert client.get("/bank/entries?course_id=course-a").json()["total"] == 1
    assert client.get("/practice/summary?course_id=course-a").json()["mistakes"] == 1
    assert client.get("/bank/entries?course_id=course-b").json()["total"] == 0
    assert client.get("/practice/summary?course_id=course-b").json()["mistakes"] == 0

    from deeptutor.services import courses_state

    monkeypatch.setattr("deeptutor.services.session.get_sqlite_session_store", lambda: store)
    bank = asyncio.run(courses_state._question_bank_state(set(), course_id="course-a"))
    assert bank["total"] == 1 and bank["wrong"] == 1


def test_analytics_separates_creation_first_mistake_and_repeat_reviews(bank):
    store, repo, client = bank
    now = datetime(2026, 9, 19, 12, tzinfo=timezone.utc).timestamp()
    entry = seed(store, source="mastery_path", result="ungraded")
    with repo.connect() as conn:
        conn.execute(
            "UPDATE notebook_entries SET created_at=? WHERE id=?", (now - 3 * DAY, entry["id"])
        )
    repo.review(entry["id"], "first-wrong", 0, "again", "A", now=now - DAY)
    repo.review(entry["id"], "second-wrong", 1, "again", "A", now=now)
    repo.review(entry["id"], "second-wrong", 1, "again", "A", now=now)
    report = repo.analytics("Asia/Shanghai", 7, now=now)
    assert report["totals"] == {"questions": 1, "mistakes": 1, "reviews": 2}
    assert len(report["daily"]) == 7
    assert report["daily"][-4] == {
        "date": "2026-09-16",
        "questions": 1,
        "mistakes": 0,
        "reviews": 0,
    }
    assert report["daily"][-2]["mistakes"] == 1
    assert report["daily"][-1]["mistakes"] == 0
    assert report["sources"] == [{"source": "mastery_path", **report["totals"]}]
    asyncio.run(store.update_notebook_entry(entry["id"], {"resolved": True}))
    assert repo.analytics("Asia/Shanghai", 7, now=now)["totals"] == report["totals"]
    assert repo.analytics("Asia/Shanghai", 7, session_ids=[], now=now)["totals"]["questions"] == 0
    assert client.get("/practice/analytics?days=8").status_code == 422
    assert client.get("/practice/analytics?timezone=not-a-zone").status_code == 422


def test_analytics_local_midnight_dst_zero_days_and_deleted_sources(bank):
    store, repo, _ = bank
    now = datetime(2026, 3, 10, 12, tzinfo=timezone.utc).timestamp()
    # These straddle local midnight during the daylight-saving transition.
    entries = [seed(store, question_id=f"dst-{i}", source="book") for i in range(2)]
    timestamps = [
        datetime(2026, 3, 8, 4, 59, tzinfo=timezone.utc).timestamp(),
        datetime(2026, 3, 8, 5, 1, tzinfo=timezone.utc).timestamp(),
    ]
    with repo.connect() as conn:
        for entry, ts in zip(entries, timestamps, strict=True):
            conn.execute("UPDATE notebook_entries SET created_at=? WHERE id=?", (ts, entry["id"]))
            conn.execute(
                "UPDATE practice_review_state SET first_wrong_at=? WHERE entry_id=?",
                (ts, entry["id"]),
            )
    data = repo.analytics("America/New_York", 7, now=now)
    by_day = {row["date"]: row for row in data["daily"]}
    assert by_day["2026-03-07"]["questions"] == by_day["2026-03-08"]["questions"] == 1
    assert by_day["2026-03-09"]["questions"] == 0
    with repo.connect() as conn:
        conn.execute("UPDATE sessions SET deleted_at=? WHERE id='lesson'", (now,))
    assert repo.analytics("America/New_York", 7, now=now)["sources"] == []


def test_analytics_counts_recalled_reviews_for_accuracy(bank):
    store, repo, client = bank
    now = datetime(2026, 9, 19, 12, tzinfo=timezone.utc).timestamp()
    entry = seed(store, source="mastery_path", result="ungraded")
    repo.review(entry["id"], "r-again", 0, "again", "A", now=now - DAY)
    repo.review(entry["id"], "r-good", 1, "good", "B", now=now - 1)
    report = repo.analytics("Asia/Shanghai", 7, now=now)
    assert report["totals"]["reviews"] == 2
    assert report["correct_reviews"] == 1
    assert repo.analytics("Asia/Shanghai", 7, session_ids=[], now=now)["correct_reviews"] == 0
    assert "correct_reviews" in client.get("/practice/analytics?days=7").json()


def test_analytics_counts_mistakes_closed_in_the_window(bank):
    store, repo, client = bank
    now = datetime(2026, 9, 19, 12, tzinfo=timezone.utc).timestamp()
    mistake = seed(store)  # captured wrong: an open mistake
    repo.review(mistake["id"], "close-1", repo.state(mistake["id"])["version"], "good", "B", now=now - 1)
    fresh = seed(store, question_id="q2", result="ungraded")
    repo.review(fresh["id"], "fresh-1", 0, "good", "B", now=now - 1)
    report = repo.analytics("UTC", 7, now=now)
    # Only the question that was a mistake counts as closed; a first-time success does not.
    assert report["resolved_mistakes"] == 1
    body = client.get("/practice/analytics?days=7").json()
    assert {"resolved_mistakes", "mastered_points"} <= set(body)


def test_insight_reports_history_preview_and_tag_mastery(bank):
    store, repo, client = bank
    entry = seed(store)
    category = asyncio.run(store.create_category("Limits"))
    asyncio.run(store.add_entry_to_category(entry["id"], category["id"]))
    version = repo.state(entry["id"])["version"]
    repo.review(entry["id"], "hist-again-0001", version, "again", "A")

    body = client.get(f"/practice/questions/{entry['id']}/insight").json()
    kinds = [item["kind"] for item in body["timeline"]]
    assert kinds == ["captured", "review"]
    assert body["timeline"][0]["correct"] is False
    assert body["timeline"][0]["answer"] == "A"
    assert body["timeline"][1]["rating"] == "again" and body["timeline"][1]["correct"] is False
    assert body["review_number"] == 2
    assert body["open_mistake"] is True
    # Answering wrong brings it back sooner than answering right.
    assert body["preview"]["again"] < body["preview"]["good"]
    mastery = body["mastery"]
    assert mastery["source"] == "tag" and mastery["name"] == "Limits"
    assert mastery["status"] == "learning"
    assert [item["correct"] for item in mastery["attempts"]] == [False]


def test_insight_without_tag_or_path_has_no_mastery_and_hidden_question_is_404(bank):
    store, _, client = bank
    entry = seed(store, result="ungraded")
    body = client.get(f"/practice/questions/{entry['id']}/insight").json()
    assert body["mastery"] is None
    assert body["open_mistake"] is False
    assert body["timeline"][0]["correct"] is None
    assert client.get("/practice/questions/999999/insight").status_code == 404


# ── Mistake reasons (prototype 这次的错因 / 和 11 月 20 日是同一类错) ──────────


@pytest.fixture
def reason_llm(monkeypatch):
    """A scripted task model: each call pops the next reply (or raises it)."""
    import deeptutor.services.llm as llm
    from deeptutor.services.settings import interface_settings

    calls: list[dict] = []
    replies: list = []

    async def complete(**kwargs):
        calls.append(kwargs)
        reply = replies.pop(0)
        if isinstance(reply, Exception):
            raise reply
        return reply

    monkeypatch.setattr(llm, "complete", complete)
    monkeypatch.setattr(interface_settings, "get_response_language", lambda default="en": "zh")
    return calls, replies


def _reason(client, entry_id, request_id, answer="A"):
    return client.post(
        f"/practice/questions/{entry_id}/mistake-reason",
        json={"request_id": request_id, "answer": answer},
    )


def test_mistake_reason_written_before_the_review_lands_on_it(bank, reason_llm):
    store, repo, client = bank
    calls, replies = reason_llm
    entry = seed(store)
    replies.append('```json\n{"reason": "把 3 当成了 2 + 2 的结果。", "same_as": 0}\n```')

    body = _reason(client, entry["id"], "wrong-attempt-0001").json()
    assert body == {"reason": "把 3 当成了 2 + 2 的结果", "same_as_at": None}
    # The model saw the question, the reference, this answer and the first attempt.
    prompt = calls[0]["prompt"]
    assert "2 + 2?" in prompt and "# 参考答案\nB" in prompt and "1. 答案：A" in prompt
    # Asking again (a remount, a retry) reuses it instead of calling the model again.
    assert _reason(client, entry["id"], "wrong-attempt-0001").json() == body
    assert len(calls) == 1

    review = {"request_id": "wrong-attempt-0001", "version": 0, "rating": "again", "answer": "A"}
    assert client.post(f"/practice/questions/{entry['id']}/review", json=review).status_code == 200
    timeline = client.get(f"/practice/questions/{entry['id']}/insight").json()["timeline"]
    assert [item["reason"] for item in timeline] == ["", "把 3 当成了 2 + 2 的结果"]
    with repo.connect() as conn:
        assert conn.execute("SELECT COUNT(*) FROM practice_mistake_reasons").fetchone()[0] == 0


def test_mistake_reason_points_at_the_earlier_mistake_of_the_same_kind(bank, reason_llm):
    store, repo, client = bank
    calls, replies = reason_llm
    entry = seed(store)
    replies.append('{"reason": "把加法算成了减一", "same_as": 0}')
    _reason(client, entry["id"], "wrong-attempt-0001")
    first = repo.review(entry["id"], "wrong-attempt-0001", 0, "again", "A")

    # Saved first, explained after: the reason still reaches the saved review.
    version = repo.state(entry["id"])["version"]
    repo.review(entry["id"], "wrong-attempt-0002", version, "again", "A")
    replies.append('{"reason": "还是把加法算成了减一", "same_as": 2}')
    body = _reason(client, entry["id"], "wrong-attempt-0002").json()
    assert body["reason"] == "还是把加法算成了减一"
    assert body["same_as_at"] == pytest.approx(first["last_review_at"])
    # The earlier attempt's own reason was offered for comparison; this one was not.
    assert "2. 答案：A；当时的错因：把加法算成了减一" in calls[1]["prompt"]
    assert "3. " not in calls[1]["prompt"]
    timeline = client.get(f"/practice/questions/{entry['id']}/insight").json()["timeline"]
    assert [item["reason"] for item in timeline][1:] == ["把加法算成了减一", "还是把加法算成了减一"]


def test_mistake_reason_only_for_wrong_answers_and_never_fails_the_review(bank, reason_llm):
    store, repo, client = bank
    calls, replies = reason_llm
    entry = seed(store)
    # A right answer, or a request ID already used for another answer, has none.
    assert _reason(client, entry["id"], "right-attempt-0001", answer="B").status_code == 422
    repo.review(entry["id"], "saved-review-0001", 0, "again", "A")
    assert _reason(client, entry["id"], "saved-review-0001", answer="B").status_code == 422
    assert _reason(client, 999999, "wrong-attempt-0009").status_code == 404
    assert calls == []

    # The model failing, timing out or rambling is an empty reason, and nothing is stored.
    replies.extend([RuntimeError("down"), "not json", '{"reason": "' + "长" * 200 + '"}'])
    for _ in range(3):
        assert _reason(client, entry["id"], "wrong-attempt-0003").json() == {
            "reason": "",
            "same_as_at": None,
        }
    assert len(calls) == 3
    with repo.connect() as conn:
        assert conn.execute("SELECT COUNT(*) FROM practice_mistake_reasons").fetchone()[0] == 0


def test_self_assessed_reviews_get_a_reason_once_rated_hard_or_again(bank, reason_llm):
    store, repo, client = bank
    _, replies = reason_llm
    entry = seed(store, question_type="short_answer", options={}, correct_answer="Four")
    # Nothing to check before the rating: a self-assessed answer waits for its review.
    assert _reason(client, entry["id"], "own-words-00000001", answer="Three").status_code == 422
    repo.review(entry["id"], "own-words-00000001", 0, "hard", "Three", self_report=True)
    replies.append('{"reason": "没有把两个 2 加起来", "same_as": 0}')
    assert _reason(client, entry["id"], "own-words-00000001", answer="Three").json()["reason"] == (
        "没有把两个 2 加起来"
    )
    version = repo.state(entry["id"])["version"]
    repo.review(entry["id"], "own-words-00000002", version, "good", "Four", self_report=True)
    assert _reason(client, entry["id"], "own-words-00000002", answer="Four").status_code == 422


def test_mistake_reason_columns_are_added_to_existing_review_history(bank):
    store, repo, _ = bank
    entry = seed(store)
    repo.review(entry["id"], "legacy-review-0001", 0, "again", "A")
    with repo.connect() as conn:
        conn.execute("ALTER TABLE practice_review_events DROP COLUMN mistake_reason")
        conn.execute("ALTER TABLE practice_review_events DROP COLUMN mistake_same_as_at")
        conn.execute("DROP TABLE practice_mistake_reasons")
    SQLiteSessionStore(store.db_path)
    SQLiteSessionStore(store.db_path)
    with repo.connect() as conn:
        row = conn.execute("SELECT * FROM practice_review_events").fetchone()
        assert row["answer"] == "A" and row["mistake_reason"] is None
    version = repo.state(entry["id"])["version"]
    repo.review(entry["id"], "after-upgrade-0001", version, "again", "A")


def _wrong_count(client, entry_id):
    items = client.get("/bank/entries").json()["items"]
    row = next(item for item in items if item["id"] == entry_id)
    return (row.get("practice") or {}).get("wrong_count")


def test_bank_rows_count_every_wrong_answer(bank):
    """Prototype practice.html 错 N 次: the first wrong answer and each review marked again."""
    store, repo, client = bank
    entry = seed(store)
    # Answered wrong where no attempt is recorded (a chat quiz, a practice set, an import): once.
    assert _wrong_count(client, entry["id"]) == 1
    for request in ("again_1", "again_2"):
        state = repo.state(entry["id"])
        repo.review(entry["id"], request, state["version"], "again", "A")
    state = repo.state(entry["id"])
    repo.review(entry["id"], "good_1", state["version"], "good", "B")
    assert _wrong_count(client, entry["id"]) == 3

    # Where attempts are recorded (mastery, reading, books), each one not fully right counts.
    other = seed(store, question_id="q2", question="3 + 3?")
    with sqlite3.connect(store.db_path) as conn:
        for index, result in enumerate(("incorrect", "partial", "correct")):
            conn.execute(
                "INSERT INTO assessment_attempts (attempt_id, notebook_entry_id, origin_ref, question_id, source,"
                " assessment_type, result, occurred_at, assessment_json) VALUES (?, ?, 'lesson', 'q2', 'mastery_path',"
                " 'check', ?, ?, '{}')",
                (f"attempt_{index}", other["id"], result, 100 + index),
            )
    assert _wrong_count(client, other["id"]) == 2

    # Never wrong: nothing to count.
    right = seed(store, question_id="q3", question="1 + 1?", user_answer="B", is_correct=True)
    assert _wrong_count(client, right["id"]) is None


def test_bank_rows_name_their_knowledge_point(bank, monkeypatch, tmp_path):
    """Prototype practice.html: a row reads 来源 · 知识点 · 错 N 次; the point is named, read once per path."""
    from deeptutor.learning.models import (
        KnowledgePoint,
        KnowledgeType,
        LearningModule,
        LearningProgress,
    )
    from deeptutor.learning.storage import LearningStore
    from deeptutor.services.practice import insight

    store, _, client = bank
    learning = LearningStore(root=tmp_path / "learning")
    learning.save(LearningProgress(book_id="path-1", modules=[LearningModule(
        id="m1", name="M", order=0, knowledge_points=[
            KnowledgePoint(id="kp-1", name="Chain rule", type=KnowledgeType.MEMORY, module_id="m1"),
            KnowledgePoint(id="kp-2", name="Product rule", type=KnowledgeType.MEMORY, module_id="m1"),
        ])], knowledge_types={"kp-1": KnowledgeType.MEMORY, "kp-2": KnowledgeType.MEMORY}))
    loads = []
    real_load = learning.load
    monkeypatch.setattr(learning, "load", lambda path_id: loads.append(path_id) or real_load(path_id))
    monkeypatch.setattr(insight, "_learning_store", lambda: learning)
    seed(store, mastery_path_id="path-1", knowledge_point_id="kp-1")
    seed(store, question_id="q2", question="d/dx uv?", mastery_path_id="path-1", knowledge_point_id="kp-2")
    seed(store, question_id="q3", question="Gone?", mastery_path_id="path-gone", knowledge_point_id="kp-9")
    seed(store, question_id="q4", question="Plain?")
    names = {item["question"]: item["knowledge_point_name"] for item in client.get("/bank/entries").json()["items"]}
    assert names == {"2 + 2?": "Chain rule", "d/dx uv?": "Product rule", "Gone?": "", "Plain?": ""}
    assert sorted(loads) == ["path-1", "path-gone"]  # each path is read once; a missing one names nothing
