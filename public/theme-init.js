(() => {
  let preferred;
  try { preferred = localStorage.getItem('quinny.theme'); } catch {}
  document.documentElement.dataset.theme = preferred === 'dark' || preferred === 'light'
    ? preferred : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
})();
