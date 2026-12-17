import gsap from 'gsap'

export function setupPlane() {
  const paper = document.querySelector('.airmail')
  const route = document.querySelector('.route')
  const svg = paper.ownerSVGElement
  const idle = gsap.to(svg, {
    y: -9,
    rotation: -2,
    yoyo: true,
    repeat: -1,
    duration: 2.6,
    ease: 'sine.inOut',
  })
  gsap.to(route, {
    strokeDashoffset: -140,
    duration: 7,
    repeat: -1,
    ease: 'none',
  })
  gsap.from(paper, {
    x: -145,
    y: 54,
    opacity: 0,
    duration: 1.15,
    ease: 'power3.out',
  })
  const tilt = gsap.quickTo(paper, 'rotation', {
    duration: 0.85,
    ease: 'power2.out',
  })
  gsap.set(paper, { svgOrigin: '460 131' })
  let flying = false
  document.addEventListener('pointermove', (e) => {
    if (!flying && e.pointerType === 'mouse')
      tilt(12 * (e.clientY / innerHeight - 0.5))
  })
  return function fly() {
    if (flying) return
    flying = true
    idle.pause()
    const bounds = paper.getBoundingClientRect()
    const w = innerWidth,
      h = innerHeight,
      size = svg.clientWidth / 640
    const x = bounds.x + bounds.width / 2,
      y = bounds.y + bounds.height / 2
    const visible = y > 0 && y < h
    const stage = document.createElementNS(svg.namespaceURI, 'svg')
    stage.classList.add('flightStage')
    stage.setAttribute('aria-hidden', 'true')
    stage.setAttribute('fill', 'none')
    stage.innerHTML =
      '<path fill="none" stroke="currentColor" stroke-width="1.7" stroke-dasharray="6 8" stroke-linecap="round"/><g class="courier"></g>'
    const trail = stage.firstChild,
      plane = stage.lastChild
    plane.innerHTML = paper.innerHTML
    plane.setAttribute(
      'transform',
      'translate(' + x + ' ' + y + ') scale(' + size + ') translate(-460 -131)',
    )
    document.body.append(stage)
    paper.style.visibility = 'hidden'
    gsap.to(route, { opacity: 0, duration: 0.32 })
    const cleanup = () => {
      stage.remove()
      paper.style.visibility = ''
      idle.resume()
      flying = false
      gsap.to(route, { opacity: 0.68, duration: 0.5 })
    }
    const timeline = gsap.timeline({
      onComplete: cleanup,
      onInterrupt: cleanup,
    })
    // Measure each arc in viewport pixels so the nose follows the tangent.
    function leg(d, duration, end) {
      const path = document.createElementNS(svg.namespaceURI, 'path')
      path.setAttribute('d', d)
      const length = path.getTotalLength()
      const state = { progress: 0 }
      function draw() {
        const t = state.progress,
          dist = length * t
        const pos = path.getPointAtLength(dist)
        const a = path.getPointAtLength(dist - 1),
          b = path.getPointAtLength(dist + 1)
        const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 37
        const z = size * (1 - 0.46 * Math.sin(t * Math.PI))
        plane.setAttribute(
          'transform',
          'translate(' +
            pos.x +
            ' ' +
            pos.y +
            ') rotate(' +
            angle +
            ') scale(' +
            z +
            ') translate(-460 -131)',
        )
        let trace = ''
        for (
          let s = Math.max(0, dist - Math.min(w * 0.37, 360));
          s < dist - z * 70;
          s += 6
        ) {
          const point = path.getPointAtLength(s)
          trace += (trace ? 'L' : 'M') + point.x + ' ' + point.y
        }
        trail.setAttribute('d', trace)
        trail.style.opacity = 0.8 * Math.sin(t * Math.PI)
      }
      timeline.to(state, {
        progress: 1,
        duration,
        ease: end ? 'power1.out' : 'power1.in',
        onUpdate: draw,
      })
    }
    if (visible)
      leg(
        'M' +
          x +
          ' ' +
          y +
          ' C' +
          (x + w * 0.21) +
          ' ' +
          (y - h * 0.27) +
          ' ' +
          w * 0.82 +
          ' ' +
          h * 0.62 +
          ' ' +
          (w + svg.clientWidth * 0.4) +
          ' ' +
          h * 0.04,
        1.14,
        false,
      )
    const destination = visible ? [x, y] : [w * 1.35, -h * 0.1]
    const [dx, dy] = destination
    leg(
      'M' +
        -svg.clientWidth * 0.4 +
        ' ' +
        h * 0.78 +
        ' C' +
        w * 0.38 +
        ' ' +
        h * 0.77 +
        ' ' +
        w * 0.59 +
        ' ' +
        h * 0.18 +
        ' ' +
        w * 0.35 +
        ' ' +
        h * 0.32 +
        ' C' +
        w * 0.1 +
        ' ' +
        h * 0.49 +
        ' ' +
        (dx - w * 0.21) +
        ' ' +
        (dy + w * 0.16) +
        ' ' +
        dx +
        ' ' +
        dy,
      1.86,
      true,
    )
    window.addEventListener('resize', () => timeline.kill(), {
      once: true,
      signal: AbortSignal.timeout(3400),
    })
  }
}
