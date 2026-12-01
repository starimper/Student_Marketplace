// Applies the saved (or system) colour theme before React renders, so the page never flashes
// light while the dark theme is selected. Kept as a file, not inline, because the production
// Content-Security-Policy only allows scripts from 'self'.
(function () {
  var theme = null;
  try {
    theme = localStorage.getItem('sm_theme');
  } catch (e) {
    /* storage blocked: use the system setting */
  }
  if (theme !== 'dark' && theme !== 'light') {
    theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  if (theme === 'dark') document.documentElement.classList.add('dark');
})();
