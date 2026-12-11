// Apply before React/CSS paint; keep key and resolution aligned with src/lib/theme.ts.
(function () {
  var preference;
  try { preference = localStorage.getItem('frotak-financeiro-theme'); } catch (_) {}
  var dark = preference === 'dark' || (preference === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').setAttribute('content', dark ? '#080a09' : '#edf1ef');
})();
