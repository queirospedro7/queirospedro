import { setupOpening } from './opening'
import gsap from 'gsap'
import { $, reduced } from '../shared/motion'

export function landscape() {
  const environment = $('#environment')
  const canvas = environment.querySelector('canvas')
  const dialog = $('dialog')
  const state = { x: 0, y: 0 }
  const opening = { value: 1 }
  if (!reduced) setupOpening(opening)
  let draw,
    request,
    stage = 0,
    progress = null,
    time = 0,
    last = 0
  let loading = false,
    lost = false,
    shown = true
  if (!reduced) {
    const x = gsap.quickTo(state, 'x', { duration: 1.1 })
    const y = gsap.quickTo(state, 'y', { duration: 1.1 })
    addEventListener('pointermove', (e) => {
      x((e.clientX / innerWidth) * 2 - 1)
      y((e.clientY / innerHeight) * 2 - 1)
    })
  }
  function visible() {
    return !lost && !document.hidden && !dialog.open && shown
  }
  function invalidate() {
    if (!visible()) return
    if (!loading) {
      loading = true
      loadScene()
    } else if (draw && !request) request = requestAnimationFrame(frame)
  }
  function frame(now) {
    request = null
    if (!visible()) return
    // The static first frame is already uploaded while the SVG draws.
    if (opening.value === 0 && progress === null) {
      invalidate()
      return
    }
    if (!reduced) time += Math.min(0.18, (now - last) / 1000)
    last = now
    try {
      draw(time, stage, state.x, state.y, progress, opening.value)
    } catch (error) {
      console.warn(error)
      fallback(true)
      return
    }
    // Once the letters and ribbon have left, the remaining backdrop is static.
    if (!reduced && (progress !== null || stage < 0.59)) invalidate()
  }
  function fallback(on) {
    lost = on
    document.body.classList.toggle('fallback', on)
    invalidate()
  }
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    fallback(true)
  })
  canvas.addEventListener('webglcontextrestored', () => fallback(false))
  dialog.addEventListener('close', invalidate)
  document.addEventListener('visibilitychange', invalidate)
  addEventListener('resize', invalidate)
  addEventListener('themechange', invalidate)
  async function loadScene() {
    try {
      const { createWorld } = await import('./world')
      draw = createWorld(canvas)
      // Link shaders and upload the geometry before revealing the canvas.
      if (visible())
        draw(time, stage, state.x, state.y, progress, opening.value)
      document.body.classList.add('ready')
      invalidate()
    } catch (error) {
      console.warn(error)
      fallback(true)
    } finally {
      canvas.dispatchEvent(new Event('prepared'))
    }
  }
  // Direct links open a project dialog before the first scene is needed.
  queueMicrotask(invalidate)

  return (flight, process = null, opacity = 1) => {
    const next = reduced ? Math.round(flight) : Math.min(flight, 0.59)
    const alpha = process == null ? Math.min(1, (1 - flight) * 3.2) : opacity
    const wasShown = shown
    shown = alpha > 0
    environment.style.opacity = alpha
    if (stage === next && progress === process && shown === wasShown) return
    stage = next
    progress = process
    invalidate()
  }
}
