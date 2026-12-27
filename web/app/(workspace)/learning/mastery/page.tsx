"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import {
  CourseScopeChip,
  useCourseScope,
} from "@/components/courses/CourseScope";
import { CreateTopicWizard } from "@/components/space/learning/CreateTopicWizard";
import { PublishTemplateDialog } from "@/components/space/learning/PublishTemplateDialog";
import { ManagePathDialog } from "@/components/space/learning/ManagePathDialog";
import { unlistedTemplates } from "@/components/space/learning/teaching";
import type { Translate } from "@/components/space/learning/format";
import { topicDisplayName } from "@/components/space/learning/format";
import { MasteryMapSection } from "@/components/learning/MasteryMapSection";
import { TopicAtlas } from "@/components/space/learning/TopicAtlas";
import { activeWorkspaceId } from "@/lib/workspace-scope";
import { learningLibrary } from "@/lib/learning-library";
import { useLearningCreation, requestedLearningCreation } from "@/components/learning/LibraryWorkspace";
import {
  fetchUnavailableMasteryTopics,
  type MasteryTopic,
  type UnavailableMasteryTopic,
} from "@/lib/learning-api";
import { listAuthorTemplates, type AuthorTemplate } from "@/lib/teaching-api";
import {
  MASTERY_OPENING_SCOPE,
  masteryOpeningMessage,
  masterySessionRoute,
} from "@/lib/mastery-mode";
import { currentTemplate } from "@/lib/mastery-templates";
import { useFinishedUnreviewed } from "@/components/catalog/FinishedReview";
import { setPendingPrompt } from "@/lib/pending-prompt";
import { setPendingLLMSelection } from "@/lib/pending-llm-selection";

function MasteryPathRoute() {
  const router = useRouter();
  const { t } = useTranslation();
  const [topics, setTopics] = useState<MasteryTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wizardOpen, setWizardOpen] = useState(requestedLearningCreation);
  const wizardTriggerRef = useRef<HTMLElement | null>(null);
  // Present when opened from a course page or a Course Study hand-off. It both
  // narrows the atlas to that course's paths and adopts whatever is built here.
  const scope = useCourseScope();
  const creation = useLearningCreation(() => setWizardOpen(true));
  const [templates, setTemplates] = useState<AuthorTemplate[]>([]);
  const [publishing, setPublishing] = useState<{
    topic: MasteryTopic;
    template?: AuthorTemplate;
  } | null>(null);
  const [managing, setManaging] = useState<AuthorTemplate | null>(null);
  const authorTriggerRef = useRef<HTMLElement | null>(null);
  const templatesRequest = useRef(0);
  // Spec 2026-11-11 §2: finished paths one has not reviewed ask for a review.
  const finishedUnreviewed = useFinishedUnreviewed();

  const loadTemplates = useCallback(async () => {
    // Overlapping reloads (after each change) settle on the newest.
    const request = ++templatesRequest.current;
    try {
      const next = await listAuthorTemplates();
      if (request === templatesRequest.current) setTemplates(next);
    } catch {
      // The atlas stays usable; the card actions simply show "publish".
      if (request === templatesRequest.current) setTemplates([]);
    }
  }, []);

  useEffect(() => {
    void loadTemplates();
  }, [loadTemplates]);

  const loadTopics = useCallback(async () => {
    setError(null);
    try {
      const result = await learningLibrary<MasteryTopic>("mastery");
      setTopics(result.items);
      if (result.unavailable_workspaces.length) setError(t("Some workspaces could not be loaded. Available content is shown."));
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : t("The atlas could not be loaded."),
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadTopics();
  }, [loadTopics]);

  // Polish batch §1: paths one joined that went away stay listed, read-only.
  const [unavailable, setUnavailable] = useState<UnavailableMasteryTopic[]>([]);
  useEffect(() => {
    let alive = true;
    fetchUnavailableMasteryTopics()
      .then((rows) => alive && setUnavailable(rows))
      .catch(() => alive && setUnavailable([]));
    return () => {
      alive = false;
    };
  }, []);

  // A course that references no path yet scopes the atlas to nothing, and the
  // empty state then invites building the first one — which is the move that
  // was previously a dead end.
  const scopedTopics = useMemo(() => {
    if (!scope) return topics;
    const allowed = new Set(scope.refIds("mastery_path"));
    return topics.filter((topic) => allowed.has(topic.path_id) && (topic.content_workspace_id ?? "") === activeWorkspaceId());
  }, [scope, topics]);

  // Publishing is offered on the owner's own cards only: an admin sees other
  // authors' paths in a separate list, where the server lets them archive
  // but never publish (D17).
  const ownTemplates = useMemo(
    () => templates.filter((template) => template.is_owner),
    [templates],
  );
  const otherTemplates = useMemo(
    () => (scope ? [] : unlistedTemplates(templates, topics)),
    [scope, templates, topics],
  );

  return (
    <>
      {creation.dialog}
      <TopicAtlas
        topics={scopedTopics}
        unavailableTopics={scope ? [] : unavailable}
        loading={loading}
        error={error}
        scopeChip={scope ? <CourseScopeChip scope={scope} /> : null}
        onCreate={(trigger) => {
          wizardTriggerRef.current = trigger;
          creation.begin();
        }}
        onRetry={() => {
          setLoading(true);
          void loadTopics();
        }}
        authorTemplates={ownTemplates}
        unlistedTemplates={otherTemplates}
        onPublish={(topic, template, trigger) => {
          authorTriggerRef.current = trigger;
          setPublishing({ topic, template });
        }}
        onManage={(template, trigger) => {
          authorTriggerRef.current = trigger;
          setManaging(template);
        }}
        finishedUnreviewed={finishedUnreviewed}
        map={!loading && scopedTopics.length > 0 ? <MasteryMapSection topics={scopedTopics.filter((topic) => topic.metadata.status !== "archived")} /> : null}
      />
      {wizardOpen && (
        <CreateTopicWizard
          returnFocusRef={wizardTriggerRef}
          onClose={() => setWizardOpen(false)}
          onCreated={async (topic, selection) => {
            setWizardOpen(false);
            await scope?.attach(
              "mastery_path",
              topic.path_id,
              topicDisplayName(topic, t as Translate),
            );
            // Straight into the goal's outline session: a goal is created
            // without an outline, and that kind of session is the one that
            // designs it — it cannot examine the learner, and it opens by
            // reading their materials rather than waiting to be prompted.
            // The button they pressed is the request; the conversation opens
            // by sending it rather than by asking them to phrase it again.
            setPendingPrompt(
              masteryOpeningMessage("outline", t),
              MASTERY_OPENING_SCOPE,
            );
            setPendingLLMSelection(
              `mastery.outline.${topic.path_id}`,
              selection,
            );
            router.push(masterySessionRoute(topic.path_id, "outline"));
          }}
        />
      )}
      {publishing && (
        <PublishTemplateDialog
          topic={publishing.topic}
          template={publishing.template}
          returnFocusRef={authorTriggerRef}
          onClose={() => {
            setPublishing(null);
            // Opening the dialog may have registered the path as a template.
            void loadTemplates();
          }}
          onPublished={() => {
            setPublishing(null);
            void loadTemplates();
          }}
        />
      )}
      {managing && (
        <ManagePathDialog
          template={currentTemplate(templates, managing)}
          returnFocusRef={authorTriggerRef}
          onClose={() => setManaging(null)}
          onChanged={() => void loadTemplates()}
        />
      )}
    </>
  );
}

export default function MasteryPathPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--muted-foreground)]" />
        </div>
      }
    >
      <MasteryPathRoute />
    </Suspense>
  );
}
