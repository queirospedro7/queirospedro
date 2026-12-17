import { $, all, move } from '../shared/motion'
import './social.css'
export function setupSocial() {
  const section = $('#redes')
  const canvas = $('#environment canvas')
  const links = all('.socialTrack a')
  let preview = null,
    scrollAt = 0,
    current = 0,
    start
  function select(i) {
    if (preview === i) return
    preview = i
    scrollAt = scrollY
    dispatchEvent(new Event('socialpreview'))
  }
  links.forEach((link, i) => {
    const hover = (e) => {
      if (e.pointerType === 'mouse') select(i)
    }
    link.addEventListener('pointerenter', hover)
    link.addEventListener('pointermove', hover)
    link.addEventListener('focus', () => select(i))
    link.addEventListener('keydown', (e) => {
      const step = ['ArrowDown', 'ArrowRight'].includes(e.key)
        ? 1
        : ['ArrowUp', 'ArrowLeft'].includes(e.key)
          ? -1
          : 0
      if (!step) return
      e.preventDefault()
      links[(i + step + links.length) % links.length].focus({
        preventScroll: true,
      })
    })
  })
  section.addEventListener('touchstart', (e) => (start = e.touches[0]), {
    passive: true,
  })
  section.addEventListener(
    'touchend',
    (e) => {
      if (!start) return
      const dx = start.clientX - e.changedTouches[0].clientX
      if (
        Math.abs(dx) >
        Math.max(46, Math.abs(start.clientY - e.changedTouches[0].clientY))
      ) {
        const index = Math.max(
          0,
          Math.min(links.length - 1, current + Math.sign(dx)),
        )
        move(
          section.offsetTop +
            ((section.offsetHeight - $('.socialStage').offsetHeight) * index) /
              (links.length - 1),
        )
      }
    },
    { passive: true },
  )
  let top, travel
  function measure(height) {
    top = section.offsetTop
    travel = section.offsetHeight - height
  }
  function render(height, y) {
    const offset = y - top
    const alpha = Math.max(
      0,
      Math.min(1, 1 + offset / height, 1 + (travel - offset) / height),
    )
    const shift =
      alpha > 0 ? Math.max(0, -offset) + Math.min(0, travel - offset) : 0
    canvas.style.translate = '0 ' + shift + 'px'
    if (Math.abs(scrollAt - y) > 24) preview = null
    current =
      preview ??
      Math.round(Math.max(0, Math.min(1, offset / travel)) * (links.length - 1))
    if (section.dataset.active !== String(current)) {
      section.dataset.active = current
      links.forEach((link, i) =>
        link.setAttribute('aria-current', String(i === current)),
      )
    }
    return { alpha, pos: current }
  }
  return { measure, render }
}
