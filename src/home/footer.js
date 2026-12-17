import gsap from 'gsap'
import { $, all, reduced } from '../shared/motion'
import outlines from '../scene/letters.json'
import './footer.css'

export function setupFooter(markers) {
  const footer = $('#indice')
  all('.processLinks button').forEach((button, i) => {
    button.onclick = () => markers[i].click()
  })
  // Same outlines as the opening, optically spaced along a straight baseline.
  const svg = $('.wordmark svg')
  const offsets = [-3.5, 67, 121, 173.3, 191.5, 226, 280.2]
  for (const [i, path] of outlines.entries()) {
    const letter = document.createElementNS(svg.namespaceURI, 'path')
    letter.setAttribute('d', path)
    letter.setAttribute('transform', 'translate(' + offsets[i] + ' 0)')
    svg.append(letter)
  }
  if (reduced) return
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      if (entry.target === svg) {
        gsap.fromTo(
          '.wordmark path',
          { y: 66 },
          {
            y: 0,
            stagger: 0.075,
            duration: 1.04,
            ease: 'back.out(1.43)',
          },
        )
      } else {
        gsap.from('.footerGrid > div', {
          y: 16,
          opacity: 0,
          duration: 0.64,
          stagger: 0.06,
          ease: 'power3.out',
        })
      }
      if (entry.target !== svg) observer.unobserve(entry.target)
    }
  })
  observer.observe(svg)
  observer.observe(footer)
  if (!matchMedia('(pointer:fine)').matches) return

  // Port of NEXO's 2D footer trail. Keep the original CSS-pixel size and frame cadence.
  const canvas = $('.lightTrail')
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const trail = []
  let visible = false,
    frame = 0
  function resize() {
    canvas.width = footer.offsetWidth
    canvas.height = footer.offsetHeight
  }
  resize()
  new ResizeObserver(resize).observe(footer)
  function animate() {
    frame = 0
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (let i = trail.length - 1; i >= 0; i--) {
      const p = trail[i]
      p.opacity -= 0.02
      p.radius += 0.45
      if (p.opacity <= 0) {
        trail.splice(i, 1)
        continue
      }
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius)
      grad.addColorStop(0, 'rgba(25,149,250,' + p.opacity * 0.95 + ')')
      grad.addColorStop(0.5, 'rgba(59,130,246,' + p.opacity * 0.4 + ')')
      grad.addColorStop(1, 'rgba(25,149,250,0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
      ctx.fill()
    }
    if (trail.length && visible) frame = requestAnimationFrame(animate)
  }
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting
      if (!visible) {
        cancelAnimationFrame(frame)
        frame = 0
        trail.length = 0
        ctx.clearRect(0, 0, canvas.width, canvas.height)
      }
    },
    { threshold: 0.01 },
  ).observe(footer)
  footer.addEventListener('mousemove', (e) => {
    if (!visible) return
    const box = footer.getBoundingClientRect()
    const x = e.clientX - box.left,
      y = e.clientY - box.top
    const last = trail.at(-1)
    if (last && Math.hypot(x - last.x, y - last.y) <= 10) return
    trail.push({ x, y, radius: 90, opacity: 1 })
    if (!frame) frame = requestAnimationFrame(animate)
  })
}
