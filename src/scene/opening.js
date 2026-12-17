import gsap from 'gsap'
import { $ } from '../shared/motion'
import paths from './letters.json'
import './opening.css'

export function setupOpening(opening) {
  const root = document.documentElement
  const canvas = $('#environment canvas')
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '-5 -89 350 118')
  svg.setAttribute('aria-hidden', 'true')
  svg.classList.add('openingMark')
  const offsets = [-3.5, 67, 121, 173.3, 191.5, 229, 285]
  paths.forEach((path, i) => {
    const letter = document.createElementNS(svg.namespaceURI, 'path')
    letter.setAttribute('d', path)
    letter.setAttribute('pathLength', '1')
    letter.setAttribute('transform', 'translate(' + offsets[i] + ' 0)')
    svg.append(letter)
  })
  let finishCurrent
  function play() {
    finishCurrent?.()
    root.classList.add('openingSite')
    document.body.classList.add('entering')
    $('.identity').append(svg)
    const events = new AbortController()
    let request,
      lastFrame,
      elapsed = 0
    opening.value = 0
    const intro = gsap.timeline({
      paused: true,
      onComplete() {
        cancelAnimationFrame(request)
        events.abort()
        svg.remove()
        document.body.classList.remove('entering')
        root.classList.remove('openingSite')
        finishCurrent = null
      },
    })
    intro
      .fromTo(
        svg.children,
        { strokeDashoffset: 1, fillOpacity: 0 },
        {
          strokeDashoffset: 0,
          autoRound: false,
          duration: 0.82,
          stagger: 0.048,
          ease: 'power1.inOut',
        },
        0,
      )
      .to(
        svg.children,
        {
          fillOpacity: 1,
          duration: 0.37,
          stagger: 0.043,
          ease: 'power2.inOut',
        },
        0.48,
      )
      .fromTo(
        svg,
        { scale: 0.88, opacity: 1 },
        { scale: 1, duration: 1.12, ease: 'power2.out' },
        0,
      )
      .to(svg, { opacity: 0, duration: 0.22, ease: 'power2.in' }, 1.12)
      .to(opening, { value: 1, duration: 0.96, ease: 'sine.inOut' }, 1.24)
      .fromTo(
        '#environment canvas',
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.2,
          ease: 'power1.out',
          clearProps: 'opacity',
        },
        1.13,
      )
      .fromTo(
        'header,.explore,.studioLink',
        { opacity: 0, y: 8 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.06,
          duration: 0.5,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        },
        1.33,
      )
    // Advance only on visible frames. A slow shader compile must not skip the reveal.
    function tick(now) {
      request = null
      if (document.hidden) return
      const delta =
        lastFrame == null ? 0 : Math.min(0.06, (now - lastFrame) / 1000)
      lastFrame = now
      elapsed += delta
      if (elapsed >= 1.12 && !document.body.matches('.ready,.fallback')) {
        elapsed = 1.12
        intro.time(elapsed)
        return
      }
      intro.time(elapsed)
      if (finishCurrent) request = requestAnimationFrame(tick)
    }
    function resume() {
      if (!request && !document.hidden && finishCurrent) {
        lastFrame = null
        request = requestAnimationFrame(tick)
      }
    }
    finishCurrent = () => intro.progress(1)
    document.addEventListener('visibilitychange', resume, {
      signal: events.signal,
    })
    canvas.addEventListener('prepared', resume, { signal: events.signal })
    for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown'])
      addEventListener(type, finishCurrent, {
        once: true,
        passive: true,
        signal: events.signal,
      })
    intro.time(0)
    resume()
  }
  if (root.classList.contains('openingSite')) play()
  $('.brand').addEventListener('click', (event) => {
    if (scrollY < 2 && !event.ctrlKey && !event.metaKey) {
      event.preventDefault()
      play()
    }
  })
}
