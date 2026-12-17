import { viewer } from './viewer'
import gsap from 'gsap'
import { $, reduced, lenis, tr } from '../shared/motion'
import { projetos as projects } from '../content/portfolio'
const dialog = $('dialog'),
  view = $('#view')
const content = (i) => ({ ...projects[i], ...tr({}, projects[i].en) })
function image(i, j) {
  const img = new Image()
  img.src = projects[i].imagens[j]
  img.alt = projects[i].nome + ' — ' + (j + 1)
  return img
}

function open(mode) {
  dialog.className = mode
  if (dialog.open) return
  dialog.showModal()
  lenis?.stop()
  document.body.style.overflow = 'hidden'
  $('#close').focus({ preventScroll: true })
  if (!reduced)
    gsap.fromTo(
      dialog,
      { clipPath: 'inset(100% 0% 0% 0%)' },
      {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 0.69,
        ease: 'power4.out',
        overwrite: true,
        clearProps: 'clipPath',
      },
    )
}

let dispose
const pathFor = (p) => '/projetos/' + p.nome.toLowerCase() + '/'
const indexFromURL = () =>
  projects.findIndex((p) => pathFor(p) === location.pathname)
const homeTitle = () =>
  tr(
    'Pedro Queirós — Design e desenvolvimento criativo',
    'Pedro Queirós — Design and creative development',
  )
function syncPage() {
  const selected = indexFromURL()
  if (selected >= 0) project(0, selected, false)
  else if (dialog.open) dialog.close()
}
export function connectGallery() {
  window.addEventListener('popstate', syncPage)
  syncPage()
  projects.forEach((p, i) => {
    const row = document.createElement('button')
    const preview = image(i, 0)
    preview.alt = ''
    preview.loading = 'lazy'
    row.append(preview, p.nome)
    row.onclick = () => project(0, i)
    $('.folioRows').append(row)
  })
}
export function project(start, selected, navigate = true) {
  const p = projects[selected]
  if (navigate) {
    const method = dialog.open ? 'replaceState' : 'pushState'
    history[method](
      { fromPortfolio: !dialog.open || history.state?.fromPortfolio },
      '',
      pathFor(p) + tr('', '?lang=en'),
    )
  }
  document.title = p.nome + ' — Pedro Queirós'
  open('detail')
  dispose?.()
  dialog.scrollTop = 0
  dispose = viewer({ index: selected, start, content, image, project })
}
$('#close').onclick = () => dialog.close()
dialog.onclose = () => {
  if (dialog.open) return
  document.title = homeTitle()
  const direct = indexFromURL() >= 0 && !history.state?.fromPortfolio
  if (direct)
    history.replaceState(null, '', '/' + tr('', '?lang=en') + '#projetos')
  else if (indexFromURL() >= 0) history.back()
  document.body.style.overflow = ''
  lenis?.start()
  if (direct) window.scrollTo(0, $('#projetos').offsetTop)
  dispose?.()
  dispose = null
  view.replaceChildren()
  dialog.className = ''
}
