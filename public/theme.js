// Apply the saved palette before the first paint, including deep links.
;(() => {
  const root = document.documentElement
  const home =
    (location.pathname === '/' || location.pathname === '/index.html') &&
    (!location.hash || location.hash === '#inicio')
  const navigation = performance.getEntriesByType('navigation')[0]?.type
  if (home && navigation === 'reload') history.scrollRestoration = 'manual'
  if (
    home &&
    navigation !== 'back_forward' &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    root.classList.add('openingSite')
  }
  function set(dark) {
    root.dataset.theme = dark ? 'dark' : 'light'
    document
      .querySelector('meta[name=theme-color]')
      ?.setAttribute('content', dark ? '#000000' : '#efefed')
    document
      .querySelector('.themeSwitch')
      ?.setAttribute('aria-pressed', String(dark))
  }
  let dark = false
  try {
    dark = localStorage.getItem('pq-theme') === 'dark'
  } catch {}
  set(dark)
  document.addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('.themeSwitch')
    button.setAttribute('aria-pressed', String(dark))
    button.onclick = () => {
      dark = !dark
      set(dark)
      try {
        localStorage.setItem('pq-theme', root.dataset.theme)
      } catch {}
      window.dispatchEvent(new Event('themechange'))
    }
  })
})()
