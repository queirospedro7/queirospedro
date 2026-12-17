import { story } from './story'
import gsap from 'gsap'
import { $, all, reduced, tr } from '../shared/motion'
import { projetos as projects } from '../content/portfolio'
import './viewer.css'
const dialog = $('dialog')
const number = (n) => String(n).padStart(2, '0')
export function viewer({ index, start, image, content, project }) {
  const p = content(index),
    n = p.imagens.length
  const nextProject = (index + 1) % projects.length
  let slide = -1,
    playing = false,
    timer,
    transition
  dialog.dataset.series = index
  $('#view').innerHTML = `
<div class="mast"><img src="/q.svg" alt="Pedro Queirós"><span></span></div>
<button class="frame"><span class="slides"></span><span class="expand" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6"/></svg></span></button>
<article><small></small><h2></h2></article>
<div class="transport">
<span class="count" aria-live="polite"></span>
<button class="auto"></button>
<button class="prev"><svg viewBox="0 0 24 24"><path d="M21 12H3m8-8-8 8 8 8"/></svg></button>
<button class="next"><svg viewBox="0 0 24 24"><path d="M3 12h18m-8-8 8 8-8 8"/></svg></button>
</div>
<section class="folioInfo">
<div class="description" aria-live="polite"><h3 class="legend"></h3><p></p></div>
<div class="thumbs"></div>
<button class="more"><span></span><strong></strong><svg viewBox="0 0 24 24"><path d="M4 20 20 4M5 4h15v15"/></svg></button>
</section>`
  const frame = $('.frame'),
    slides = $('.slides'),
    auto = $('.auto')
  $('.mast span').textContent =
    tr('Projeto ', 'Project ') +
    number(index + 1) +
    ' / ' +
    number(projects.length)
  $('dialog article small').textContent = p.area
  $('dialog article h2').textContent = p.nome
  $('.more span').textContent = tr('Próximo projeto', 'Next project')
  $('.more strong').textContent = projects[nextProject].nome
  $('.more').onclick = () => {
    $('#close').focus({ preventScroll: true })
    project(0, nextProject)
  }
  const disposeStory = story(
    dialog,
    index,
    p,
    projects[nextProject],
    $('.more').onclick,
  )
  const explore = document.createElement('button')
  explore.className = 'exploreCase'
  explore.textContent = tr('Explorar projeto ↓', 'Explore project ↓')
  explore.onclick = () =>
    dialog.scrollTo({
      top: $('#view').offsetHeight,
      behavior: reduced ? 'instant' : 'smooth',
    })
  $('.description').append(explore)
  function schedule() {
    clearTimeout(timer)
    if (playing) timer = setTimeout(() => change(slide + 1, true), 4500)
    auto.textContent = playing ? 'Ⅱ' : '▶'
    auto.setAttribute(
      'aria-label',
      playing ? tr('Pausar', 'Pause') : tr('Reprodução automática', 'Autoplay'),
    )
    auto.setAttribute('aria-pressed', String(playing))
  }
  auto.onclick = () => {
    playing = !playing
    schedule()
  }
  function change(target, automatic = false) {
    if (!automatic) playing = false
    schedule()
    const next = (target + n) % n
    if (slide === next) return
    const dir = target > slide ? 1 : -1
    slide = next
    const img = image(index, slide)
    const label = p.legendas?.[slide] || img.alt
    img.alt = label
    img.draggable = false
    $('.legend').textContent = label
    $('.count').textContent = number(slide + 1) + ' / ' + number(n)
    $('.description p').textContent =
      slide === 0 ? p.texto : p.detalhes[slide - 1]
    all('.thumbs button').forEach((b, j) =>
      b.setAttribute('aria-current', String(j === slide)),
    )
    transition?.progress(1)
    const prev = slides.lastElementChild
    slides.append(img)
    if (reduced) {
      prev?.remove()
      return
    }
    transition = gsap.timeline({
      defaults: { duration: 0.85, ease: 'power3.inOut' },
      onComplete: () => prev?.remove(),
    })
    const axis = index === 0 ? 'yPercent' : 'xPercent'
    const edge =
      index === 0 ? '100% 0 0 0' : dir === 1 ? '0 0 0 100%' : '0 100% 0 0'
    if (prev) transition.to(prev, { [axis]: -dir * 6, scale: 1.13 }, 0)
    transition
      .fromTo(
        img,
        {
          clipPath:
            prev && index !== 2 ? 'inset(' + edge + ')' : 'inset(0 0 0 0)',
          scale: prev ? 1.12 : 1.075,
          opacity: prev && index === 2 ? 0 : 1,
        },
        {
          clipPath: 'inset(0 0 0 0)',
          scale: 1,
          opacity: 1,
          clearProps: 'transform,clipPath,opacity',
        },
        0,
      )
      .fromTo(
        '.description',
        { y: 15, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, ease: 'power2.out' },
        0.16,
      )
  }
  p.imagens.forEach((_, j) => {
    const b = document.createElement('button')
    b.append(image(index, j))
    b.setAttribute('aria-label', p.legendas?.[j] || p.nome + ' ' + (j + 1))
    b.onclick = () => change(j)
    $('.thumbs').append(b)
  })
  $('.prev').setAttribute('aria-label', tr('Imagem anterior', 'Previous image'))
  $('.next').setAttribute('aria-label', tr('Imagem seguinte', 'Next image'))
  $('.prev').onclick = () => change(slide - 1)
  $('.next').onclick = () => change(slide + 1)
  function zoom(on) {
    const before = frame.getBoundingClientRect()
    dialog.classList.toggle('zoom', on)
    frame.scrollLeft = (frame.scrollWidth - frame.clientWidth) / 2
    frame.setAttribute(
      'aria-label',
      on
        ? tr('Reduzir imagem', 'Shrink image')
        : tr('Ampliar imagem', 'Enlarge image'),
    )
    dialog.scrollTop = 0
    if (!reduced) {
      const after = frame.getBoundingClientRect()
      frame.animate(
        [
          {
            transform:
              'translate(' +
              (before.left - after.left) +
              'px,' +
              (before.top - after.top) +
              'px) scale(' +
              before.width / after.width +
              ',' +
              before.height / after.height +
              ')',
          },
          { transform: 'none' },
        ],
        { duration: 540, easing: 'cubic-bezier(.22,1,.36,1)' },
      )
    }
  }
  frame.setAttribute('aria-label', tr('Ampliar imagem', 'Enlarge image'))
  frame.onclick = () => zoom(!dialog.classList.contains('zoom'))
  dialog.oncancel = (e) => {
    if (dialog.classList.contains('zoom')) {
      e.preventDefault()
      zoom(false)
    }
  }
  dialog.onkeydown = (e) => {
    if (e.target.closest('.casePages')) return
    if (e.key === 'ArrowRight') change(slide + 1)
    if (e.key === 'ArrowLeft') change(slide - 1)
  }
  let touch
  const gestures = new AbortController()
  dialog.addEventListener('touchcancel', () => (touch = null), {
    signal: gestures.signal,
  })
  const options = { passive: true, signal: gestures.signal }
  dialog.addEventListener(
    'touchstart',
    (e) => (touch = e.target.closest('.casePages') ? null : e.touches[0]),
    options,
  )
  dialog.addEventListener(
    'touchend',
    (e) => {
      if (
        !touch ||
        (dialog.classList.contains('zoom') &&
          frame.scrollWidth > frame.clientWidth + 1)
      )
        return
      const end = e.changedTouches[0],
        dx = touch.clientX - end.clientX,
        dy = touch.clientY - end.clientY
      touch = null
      if (Math.abs(dx) > Math.max(46, Math.abs(dy)))
        change(slide + Math.sign(dx))
    },
    options,
  )
  change(start)
  const entry = reduced
    ? null
    : gsap.from('dialog article>*,.thumbs,.more,.transport', {
        opacity: 0,
        y: 24,
        duration: 0.62,
        delay: 0.18,
        stagger: 0.046,
        ease: 'power3.out',
      })
  return () => {
    clearTimeout(timer)
    disposeStory()
    transition?.kill()
    entry?.kill()
    gestures.abort()
    touch = null
    dialog.onkeydown = dialog.oncancel = null
    delete dialog.dataset.series
  }
}
