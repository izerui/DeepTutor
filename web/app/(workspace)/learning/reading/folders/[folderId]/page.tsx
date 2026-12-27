import { ReadingLibraryPage } from "@/components/reading/library/ReadingLibrary";

export default async function ImmersiveReadingFolderRoute({
  params,
}: {
  params: Promise<{ folderId: string }>;
}) {
  const { folderId } = await params;
  return <ReadingLibraryPage folderId={decodeURIComponent(folderId)} />;
}
