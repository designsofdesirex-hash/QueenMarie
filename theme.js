const siteThemes = {emerald:'Emerald, White and Tangerine',jet:'Jet Black, Smoke Grey and Flash Red',navy:'Ink Navy, Pearl White and Electric Coral'};
try {
  const saved = localStorage.getItem('queenmarie-theme');
  if (Object.hasOwn(siteThemes,saved)) document.documentElement.dataset.theme = saved;
  else if (saved) localStorage.removeItem('queenmarie-theme');
} catch {}
