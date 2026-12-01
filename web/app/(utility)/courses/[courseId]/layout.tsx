import { GeogebraTabProvider } from "@/context/GeogebraTabContext";
import { QuizFollowupProvider } from "@/context/QuizFollowupContext";
import { ChatRuntimeProvider } from "@/features/chat";

/**
 * The subject page embeds the course assistant, so it needs a chat runtime.
 * The (utility) group mounts none, so this is the only one in this subtree.
 * The quiz/GeoGebra providers are what ChatMessageList requires.
 */
export default function CourseDetailLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <ChatRuntimeProvider>
      <QuizFollowupProvider>
        <GeogebraTabProvider>{children}</GeogebraTabProvider>
      </QuizFollowupProvider>
    </ChatRuntimeProvider>
  );
}
