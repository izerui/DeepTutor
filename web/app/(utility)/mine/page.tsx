import { FeaturePage } from "@/components/layout/FeaturePage";
import TasksHub from "@/components/tasks/TasksHub";

/** "What I made": one's own courses, their lessons, listing and announcements. */
export default function MinePage() {
  return <FeaturePage><TasksHub part="made" /></FeaturePage>;
}
