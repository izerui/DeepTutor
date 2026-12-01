/**
 * ThemeScript - clears palette classes left by older builds before React
 * hydration, so the single warm-paper palette on `:root` paints from the
 * first frame (no flash of a stale dark theme).
 *
 * Must be a Server Component: in Next.js / React 19, <script> tags rendered
 * by Client Components are inert on the client. Rendering it from the server
 * inlines the snippet into the SSR HTML so the browser executes it before
 * hydration.
 */
export default function ThemeScript() {
  const themeScript = `
    (function() {
      try {
        document.documentElement.classList.remove('dark', 'theme-glass', 'theme-snow');
        localStorage.setItem('deeptutor-theme', 'light');
      } catch (e) {
        /* localStorage may be disabled */
      }
    })();
  `;

  return (
    <script
      dangerouslySetInnerHTML={{ __html: themeScript }}
      suppressHydrationWarning
    />
  );
}
