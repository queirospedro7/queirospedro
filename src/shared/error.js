import gsap from 'gsap'
import { reduced, tr } from './motion'
import { setupPage } from './sub'
import './error.css'

setupPage(() => {
  document.title =
    '404 — ' +
    tr('Página não encontrada', 'Page not found') +
    ' · Pedro Queirós'
})
if (!reduced) {
  gsap.from('.four', {
    rotationY: (i) => (i ? 72 : -72),
    xPercent: (i) => (i ? 38 : -38),
    opacity: 0,
    duration: 1.05,
    ease: 'power4.out',
    clearProps: 'transform,opacity',
  })
  gsap.from('.missing h1,.missing p', {
    y: 15,
    duration: 0.85,
    ease: 'power3.out',
    stagger: 0.07,
  })
}
