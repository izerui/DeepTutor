"""The progress list reports how many waypoints the learner has cleared."""

from deeptutor.learning.models import (
    KnowledgePoint,
    LearnerMasteryOverride,
    LearningModule,
    LearningProgress,
)
from deeptutor.learning.service import LearningService
from deeptutor.learning.storage import LearningStore


def test_list_progress_counts_mastered_knowledge_points(tmp_path):
    service = LearningService(LearningStore(tmp_path))
    points = [
        KnowledgePoint(id=f"kp{i}", name=f"Point {i}", type="memory", module_id="m")
        for i in range(3)
    ]
    service.save(
        LearningProgress(
            book_id="p",
            modules=[LearningModule(id="m", name="Module", order=0, knowledge_points=points)],
            mastery_levels={"kp0": 1.0, "kp1": 0.1},
            learner_mastery_overrides={"kp2": LearnerMasteryOverride(knowledge_point_id="kp2")},
        )
    )
    (summary,) = service.list_progress()["summaries"]
    assert summary["kp_count"] == 3
    assert summary["mastered_kp_count"] == 2
