import { setupSocial } from './social'
import '@fontsource-variable/manrope'
import '../projects/dialog.css'
import { showcase } from '../projects/showcase'
import { setupProfile } from './profile'

import './studio.css'
import { setupFooter } from './footer'
import { $, all, tr, language, initial, move, reduced } from '../shared/motion'
import { landscape } from '../scene/landscape'
import { connectGallery } from '../projects/gallery'
const gallery = $('#projetos'),
  stage = landscape()
const { measureWork, renderWork } = showcase()
const clamp = (v) => Math.min(1, Math.max(0, v))
const opening = $('.opening'),
  environment = $('#environment'),
  statement = $('#statement')
const words = all('#statement p')
let screen,
  height,
  workTop,
  processTop,
  processTravel,
  footerTop,
  lastChapter,
  pastIntro
function translate(code) {
  language(code)
  document.title = tr(
    'Pedro Queirós — Design e desenvolvimento criativo',
    'Pedro Queirós — Design and creative development',
  )
  for (const heading of words) {
    const name = heading.textContent.trim()
    heading.setAttribute('aria-label', name)
    heading.replaceChildren(
      ...Array.from(name, (letter) => {
        const span = document.createElement('span')
        span.textContent = letter
        return span
      }),
    )
  }
  measure()
}
function measure() {
  screen = opening.offsetHeight
  height = $('#inicio').offsetHeight - screen

  pastIntro = false
  workTop = gallery.offsetTop
  processTop = processSection.offsetTop
  processTravel = processSection.offsetHeight - screen
  footerTop = $('footer').getBoundingClientRect().top + scrollY
  measureWork(screen)
  socialSection.measure(screen)
  scroll()
}
function scroll() {
  const y = scrollY,
    hero = clamp(y / height),
    offset = y - workTop
  updateProfile(y, height + screen)
  renderWork(screen, offset)
  const flight = clamp(hero * 1.77)
  const top = processTop - y
  const end = top + processTravel
  const p = clamp(-top / processTravel)
  const alpha = clamp(1 - top / screen) * clamp(1 + end / screen)
  const active = Math.round(p * 2)
  const social = socialSection.render(screen, y)
  if (social.alpha > 0) stage(flight, 2 + social.pos, social.alpha)
  else stage(flight, alpha > 0 ? (reduced ? active / 2 : p) : null, alpha)
  document.body.classList.toggle('atFooter', footerTop - y < screen * 0.54)
  if (lastChapter !== p) {
    lastChapter = p
    chapters.forEach((el, i) => {
      const distance = i - p * 2
      const on = i === active
      if (el.getAttribute('aria-hidden') !== String(!on)) {
        el.inert = !on
        el.setAttribute('aria-hidden', String(!on))
        markers[i].setAttribute('aria-current', String(on))
        el.style.opacity = Number(on)
      }
      if (!reduced) el.style.transform = 'translateY(' + distance * 48 + 'px)'
    })
  }
  const beyond = y >= height + screen * 0.56
  if (pastIntro && beyond) return
  pastIntro = beyond
  const title = clamp(1 - flight * 3)
  environment.style.setProperty('--shadow', title)
  document.body.classList.toggle('endpage', flight > 0.28)
  opening.inert = flight > 0.25
  opening.style.opacity = title

  const ease = (n) => {
    const t = clamp(n)
    return t * t * (3 - 2 * t)
  }
  const profileEnter = clamp((y - height) / screen)
  const out = ease(profileEnter / 0.53)
  statement.style.opacity = reduced
    ? Number(hero > 0.49 && profileEnter < 0.25)
    : ease((hero - 0.33) / 0.18) * (1 - out)
  if (!reduced && hero > 0.32 && profileEnter < 0.56) {
    statement.style.transform = 'translateY(' + -out * 16 + 'svh)'
    words.forEach((word, i) => {
      Array.from(word.children).forEach((letter, j) => {
        const lift =
          1 -
          ease(
            (hero - 0.32 - i * 0.09 - (0.1 * j) / word.children.length) / 0.21,
          )
        letter.style.transform =
          'translateY(' + lift * 60 + '%) rotateX(' + lift * 67 + 'deg)'
        letter.style.opacity = 1 - lift
      })
    })
  }
}
const updateProfile = setupProfile()
const socialSection = setupSocial()
for (const b of all('.language button')) b.onclick = () => translate(b.lang)
const markers = all('.markers button'),
  chapters = all('.chapters>div'),
  processSection = $('#processo')
markers.forEach(
  (b, i) =>
    (b.onclick = () =>
      move(
        processSection.offsetTop +
          ((processSection.offsetHeight - screen) * i) / 2,
      )),
)
setupFooter(markers)
translate(initial)
connectGallery()
addEventListener('themechange', scroll)
addEventListener('socialpreview', scroll)
new ResizeObserver(measure).observe($('main'))
document.fonts.ready.then(measure)
addEventListener('resize', measure)
addEventListener('scroll', scroll, { passive: true })
