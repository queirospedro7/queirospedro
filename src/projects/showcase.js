import { $, reduced, move } from '../shared/motion'
import { project } from './gallery'
import { projetos } from '../content/portfolio'
import './showcase.css'
import gsap from 'gsap'

const clamp = (v) => Math.max(0, Math.min(1, v))
function smooth(v) {
  const n = clamp(v)
  return n * n * (3 - 2 * n)
}
function node(parent, tag, cls, pt, en) {
  const el = document.createElement(tag)
  if (cls) el.className = cls
  if (pt) el.textContent = pt
  if (en) el.dataset.en = en
  parent.append(el)
  return el
}

function artwork(parent, p, i, j) {
  const button = node(parent, 'button', j ? 'screenShot' : 'poster')
  button.onclick = () => project(j, i)
  const image = node(button, 'img')
  image.decoding = 'async'
  if (j) image.loading = 'lazy'
  image.alt = p.nome
  image.src = p.imagens[j]
  node(button, 'span', 'imageLabel', p.legendas[j], p.en.legendas[j])
  if (j) return button
  const cursor = node(button, 'span', 'viewCursor', '↗')
  cursor.setAttribute('aria-hidden', 'true')
  if (!reduced && matchMedia('(pointer:fine)').matches) {
    const x = gsap.quickTo(cursor, '--pointer-x', {
      duration: 0.33,
      ease: 'power3.out',
    })
    const y = gsap.quickTo(cursor, '--pointer-y', {
      duration: 0.33,
      ease: 'power3.out',
    })
    button.onpointerenter = button.onpointermove = (e) => {
      const rect = button.getBoundingClientRect()
      x(e.clientX - rect.left)
      y(e.clientY)
      cursor.style.top = -rect.top + 'px'
    }
  }
  return button
}

// Scroll-driven product vignettes. The cover itself still opens the gallery.
function vignette(poster, i) {
  const panel = node(
    poster,
    'span',
    'stamp ' + ['lesson', 'agenda', 'browserDemo'][i],
  )
  panel.setAttribute('aria-hidden', 'true')
  if (i === 0) {
    node(panel, 'small', '', 'NEXO   /   Aula 01', 'NEXO   /   Lesson 01')
    node(panel, 'b', '', 'HTML e CSS', 'HTML and CSS')
    node(panel, 'span', 'lessonBar')
    node(
      panel,
      'span',
      'lessonLabel',
      'Estrutura de uma página',
      'Page structure',
    )
  } else if (i === 1) {
    node(panel, 'small', '', 'Pace   /   Rotina', 'Pace   /   Routine')
    node(panel, 'b', '', 'Hoje', 'Today')
    for (const [pt, en] of [
      ['Correr', 'Go for a run'],
      ['Rever o desenho', 'Review the design'],
      ['Testar a aplicação', 'Test the app'],
    ]) {
      const task = node(panel, 'span', 'task')
      node(task, 'i', '', '✓')
      node(task, 'span', '', pt, en)
    }
  } else {
    node(panel, 'b', '', 'Orbi')
    const bar = node(panel, 'span', 'searchDemo')
    node(bar, 'i', 'searchLens')
    node(bar, 'span', 'query', 'Pedro Queirós')
    node(bar, 'i', '', '→')
  }
}

function expand(poster, i, pan, close) {
  const open = smooth((pan - 0.2) / 0.58)
  const inset = 1 - open
  const play = smooth((pan - 0.46) / 0.51)
  const focus = smooth((pan - 0.425) / 0.255) * (1 - close)
  const x = [15, 7, 23][i] * inset + 6 * close
  const y = [10, 20, 37][i] * inset
  const radius = [1.6, 0, 45][i] * inset + close
  poster.style.clipPath =
    'inset(' + y + '% ' + x + '% round ' + radius + 'vmin)'
  const style = poster.style
  style.setProperty('--shift', (pan - 0.5) * 8 + close * 5 + '%')
  style.setProperty(
    '--zoom',
    1.09 + inset * [0.1, 0.24, 0.15][i] + close * 0.16,
  )
  style.setProperty('--focus', focus)
  style.setProperty('--play', play)
  if (i === 1) {
    style.setProperty('--stride', -inset * 9 + '%')
    style.setProperty('--gap', inset * 3.4 + '%')
    for (let j = 0; j < 3; j++)
      style.setProperty('--task' + j, smooth((pan - 0.57 - 0.13 * j) / 0.09))
  }
  if (i === 2)
    style.setProperty('--typed', (100 * Math.round(play * 13)) / 13 + '%')
}
function setupPrelude() {
  if (reduced) return null
  const stage = $('.workPrelude'),
    heading = $('.workIndex h2')
  const covers = projetos.map((p) => {
    const img = node(stage, 'img')
    img.decoding = 'async'
    img.fetchPriority = 'low'
    img.src = p.imagens[0]
    img.alt = ''
    return img
  })
  let moving = false,
    height,
    size,
    dx,
    baseline,
    half,
    cardWidth
  function measure(vh) {
    height = stage.offsetHeight
    const center = stage.clientWidth / 2
    half = heading.offsetHeight / 2
    size = Math.min((center * 1.58) / heading.offsetWidth, (vh * 0.16) / half)
    dx = center - heading.offsetLeft - heading.offsetWidth / 2
    baseline = heading.offsetTop + half
    cardWidth = covers[0].offsetWidth
  }
  function render(vh, offset) {
    const distance = -offset / vh
    if (distance <= 0 || distance > 1 + height / vh) {
      if (moving) {
        heading.style.transform = ''
        heading.style.removeProperty('--split')
        document.body.classList.remove('workIntro')
        stage.nextElementSibling.style.removeProperty('--index-ready')
        stage.style.visibility = 'hidden'
        moving = false
      }
      return
    }
    moving = true
    stage.style.visibility = 'visible'
    const top = distance - height / vh
    document.body.classList.toggle('workIntro', top < 0.42 && distance > 0.11)
    const land = smooth((0.93 - distance) / 0.79)
    const appear = smooth((0.93 - top) / 0.85)
    stage.nextElementSibling.style.setProperty(
      '--index-ready',
      smooth((0.33 - distance) / 0.19),
    )
    // Keep the title inside the blue panel until it docks in the index.
    const scale = 1 + (size - 1) * (1 - land)
    const floatY = Math.max(0, top) + 0.66 + (1 - appear) * 0.12
    const dy = (floatY * vh - distance * vh - baseline) * (1 - land)
    // The part crossing the panel edge takes on the index ink colour.
    const split = half - (baseline + dy) / scale
    heading.style.setProperty('--split', split + 'px')
    heading.style.transform =
      'translate3d(' +
      dx * (1 - land) +
      'px,' +
      dy +
      'px,0) scale(' +
      scale +
      ')'
    const spread = smooth((0.81 - top) / 0.78)
    const leave = smooth((0.91 - distance) / 0.65)
    covers.forEach((img, i) => {
      const side = i - 1
      const lift = smooth((0.98 - top - 0.075 * i) / 0.79)
      const y =
        (Math.max(0, top) +
          0.325 +
          Math.abs(side) * 0.038 +
          0.08 * (1 - lift) -
          0.65 * leave -
          top) *
        vh
      img.style.transform =
        'translate(-50%,-50%) translate3d(' +
        side * cardWidth * 0.82 * spread +
        'px,' +
        y +
        'px,0) rotate(' +
        side * spread * 12 +
        'deg) scale(' +
        (0.65 + 0.35 * lift) +
        ')'
    })
  }
  return { measure, render }
}
export function showcase() {
  const gallery = $('#projetos')
  const prelude = setupPrelude()
  function go(i) {
    const top =
      i === 0
        ? gallery.offsetTop
        : items[i].section.getBoundingClientRect().top +
          scrollY -
          innerHeight * 0.16
    move(top)
  }
  const items = projetos.map((p, i) => {
    const tab = node($('.tabs'), 'button', '', p.nome)
    tab.onclick = () => go(i)
    const section = node($('.cases'), 'section', 'caseStudy')
    const title = node(section, 'div', 'caseTitle')
    const h = node(title, 'h3')
    h.setAttribute('aria-label', p.nome)
    const letters = Array.from(p.nome, (c) => node(h, 'span', '', c))
    node(title, 'sup', '', String(i + 1).padStart(2, '0'))
    const info = node(title, 'div', 'caseInfo')
    node(info, 'strong', '', p.resumo, p.en.resumo)
    node(info, 'span', '', p.area, p.en.area)
    const inspect = node(title, 'button', 'inspect')
    node(inspect, 'span', '', 'Ver projeto', 'View project')
    node(inspect, 'i', '', '↗').setAttribute('aria-hidden', 'true')
    inspect.onclick = () => project(0, i)
    const track = node(section, 'div', 'cinema')
    const poster = artwork(track, p, i, 0)
    vignette(poster, i)
    const pair = node(section, 'div', 'pair')
    const views = p.imagens.slice(1).map((_, k) => {
      const figure = node(pair, 'figure')
      const button = artwork(figure, p, i, k + 1)
      const caption = node(figure, 'figcaption')
      node(caption, 'span', '', p.notas[k], p.en.notas[k])
      return { figure, button }
    })
    return { section, title, tab, letters, track, poster, views, info, inspect }
  })
  // Geometry is stable during scroll. Only the sticky cover moves inside its track.
  let bounds,
    height,
    active = -1
  function measureWork(vh) {
    prelude?.measure(vh)
    const origin = gallery.getBoundingClientRect().top
    height = gallery.offsetHeight
    function box(element) {
      const rect = element.getBoundingClientRect()
      return {
        top: rect.top - origin,
        bottom: rect.bottom - origin,
        height: rect.height,
      }
    }
    bounds = items.map(({ section, title, track, poster, views }) => ({
      block: box(section),
      heading: box(title),
      track: box(track),
      posterHeight: poster.offsetHeight,
      details: views.map((v) => box(v.figure)),
    }))
  }
  function renderWork(vh, offset) {
    prelude?.render(vh, offset)
    if (offset <= -vh || offset > height) {
      if (active >= 0) {
        document.body.classList.remove('inCinema', 'workBar')
        delete document.body.dataset.case
        active = -1
      }
      return
    }
    const current = Math.max(
      0,
      bounds.findLastIndex((b) => b.block.top < offset + vh * 0.45),
    )
    if (current !== active) {
      items.forEach(({ tab }, i) =>
        tab.setAttribute('aria-current', String(i === current)),
      )
      active = current
    }
    const bar = Math.max(
      0,
      bounds.findLastIndex((b) => b.block.top < offset + vh * 0.32),
    )
    document.body.classList.toggle(
      'workBar',
      offset > -vh * 0.13 && bounds.at(-1).block.bottom > offset,
    )
    if (document.body.dataset.case !== String(bar))
      document.body.dataset.case = bar
    if (reduced) return
    document.body.classList.toggle(
      'inCinema',
      bounds.some(
        ({ track, block }, i) =>
          (track.top < offset + vh * 0.14 &&
            track.bottom > offset + vh * 0.68) ||
          (i > 0 &&
            block.top < offset + vh * 0.51 &&
            block.top > offset + vh * 0.21),
      ),
    )
    items.forEach(({ letters, info, inspect, poster, views }, i) => {
      const { block, heading, track, posterHeight, details } = bounds[i]
      if (block.top > offset + vh || block.bottom < offset) return
      const artTop = Math.min(
        Math.max(0, track.top - offset),
        track.bottom - posterHeight - offset,
      )
      const intro = clamp((vh + offset - heading.top) / vh)
      if (items[i].intro !== intro) {
        items[i].intro = intro
        letters.forEach((letter, j) => {
          const lift = 1 - smooth((intro - 0.015 * j) / 0.22)
          letter.style.transform =
            'translateY(' + lift * 114 + '%) rotateX(' + lift * 86 + 'deg)'
        })
        const show = smooth((intro - 0.05) / 0.21)
        info.style.opacity = inspect.style.opacity = show
        info.style.translate = '0 ' + (1 - show) * 25 + 'px'
        inspect.style.rotate = (1 - show) * 30 + 'deg'
      }
      if (poster.matches(':hover'))
        poster.querySelector('.viewCursor').style.top = -artTop + 'px'
      const pan = clamp((vh + offset - track.top) / track.height)
      const close = smooth(-artTop / vh)
      if (items[i].pan !== pan || items[i].close !== close) {
        items[i].pan = pan
        items[i].close = close
        expand(poster, i, pan, close)
      }
      views.forEach(({ button, figure }, k) => {
        const progress =
          (vh + offset - details[k].top) /
          Math.min(vh * 0.48, details[k].height * 0.93)
        const value = Math.min(1.28, Math.max(0, progress))
        if (views[k].progress === value) return
        views[k].progress = value
        const remaining = 1 - smooth(value)
        button.style.transform =
          'translateY(' +
          remaining * 10 +
          '%) rotateX(' +
          remaining * 22 +
          'deg) rotateZ(' +
          remaining * (k ? 3 : -3) +
          'deg)'
        button.style.clipPath =
          'inset(' +
          remaining * 16 +
          '% ' +
          remaining * 23 +
          '% round ' +
          remaining * 52 +
          'px)'
        button.style.setProperty('--zoom', 1 + remaining * 0.42)
        figure.lastElementChild.style.opacity = smooth(progress - 0.28)
      })
    })
  }
  return { measureWork, renderWork }
}
