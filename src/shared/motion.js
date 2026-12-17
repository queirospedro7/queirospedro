import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import './theme.css'
import gsap from 'gsap'
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
if (document.documentElement.classList.contains('openingSite')) {
  window.scrollTo({ top: 0, behavior: 'instant' })
}
export const lenis = reduced
  ? null
  : new Lenis({ autoRaf: true, anchors: true, lerp: 0.085 })
export const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)]
export const tr = (pt, en) => (document.documentElement.lang === 'en' ? en : pt)
export function language(code) {
  document.documentElement.lang = code === 'en' ? 'en' : 'pt-PT'
  for (const el of all('[data-en]')) {
    el.dataset.pt ??= el.textContent
    el.textContent = tr(el.dataset.pt, el.dataset.en)
  }
  for (const b of all('.language button'))
    b.setAttribute('aria-pressed', String(b.lang === code))
  for (const a of all('a[href^="/"]')) {
    const url = new URL(a.href)
    if (code === 'en') url.searchParams.set('lang', 'en')
    else url.searchParams.delete('lang')
    a.setAttribute('href', url.pathname + url.search + url.hash)
  }
}
export const initial =
  new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'pt'
export function move(top) {
  if (lenis) lenis.scrollTo(top, { duration: 1.28 })
  else window.scrollTo({ top, behavior: 'instant' })
}
if (!reduced && matchMedia('(pointer:fine)').matches) {
  const ring = document.createElement('div')
  ring.className = 'ring'
  document.body.append(ring)
  const x = gsap.quickTo(ring, 'x', { duration: 0.32 }),
    y = gsap.quickTo(ring, 'y', { duration: 0.32 })
  document.addEventListener('pointermove', (e) => {
    ring.style.opacity = 1
    ring.classList.toggle('over', !!e.target.closest('a,button,input,textarea'))
    x(e.clientX)
    y(e.clientY)
  })
  document.documentElement.onpointerleave = () => (ring.style.opacity = 0)
}
