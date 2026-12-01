/**
 * Shell for the Courses surface. The index wraps itself in FeaturePage; the
 * subject page lays out its own three columns at full width.
 */
export default function CoursesLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <div className="h-full min-h-0">{children}</div>;
}
