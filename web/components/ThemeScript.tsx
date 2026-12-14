/**
 * Paint the device palette before hydration. Keep the fallback in sync with lib/theme.
 *
 * Must be a Server Component: in Next.js / React 19, <script> tags rendered
 * by Client Components are inert on the client. Rendering it from the server
 * inlines the snippet into the SSR HTML so the browser executes it before
 * hydration.
 */
export default function ThemeScript() {
  const themeScript = `
    (function() {
      var root = document.documentElement, mode;
      try {
        mode = localStorage.getItem('deeptutor-theme-v2');
        if (!mode && localStorage.getItem('deeptutor-theme') === 'dark') mode = 'dark';
      } catch (e) {}
      var dark = mode === 'dark' || ((!mode || mode === 'system') &&
        window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.classList.remove('theme-glass', 'theme-snow');
      root.classList.toggle('dark', !!dark);
      root.dataset.theme = dark ? 'dark' : 'light';
    })();
  `;

  return (
    <script
      dangerouslySetInnerHTML={{ __html: themeScript }}
      suppressHydrationWarning
    />
  );
}
