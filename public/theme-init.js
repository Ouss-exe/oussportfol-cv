(function () {
  try {
    var saved = localStorage.getItem('oussportfol-theme');
    var theme =
      saved === 'dark' || saved === 'light'
        ? saved
        : window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#101216' : '#F6F4EF');
    }
  } catch (e) {
    // Fallback gracefully when storage is unavailable
  }
})();
