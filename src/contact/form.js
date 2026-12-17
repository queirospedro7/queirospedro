import { setupPage } from '../shared/sub'
import { $, reduced, tr } from '../shared/motion'
import { setupPlane } from './plane'
import './contact.css'
import gsap from 'gsap'

setupPage()
setupForm()

function setupForm() {
  const form = $('form'),
    submit = $('form button'),
    feedback = $('[role=status]')
  const topic = new URLSearchParams(location.search).get('assunto')
  const choices = form.elements.assunto
  choices.value = topic || ''
  const fly = reduced ? null : setupPlane()
  if (!reduced)
    gsap.from(
      'header,.letterIntro h1,.letterIntro p,fieldset,.field,.sendLine',
      {
        opacity: 0,
        y: 18,
        duration: 0.72,
        ease: 'power3.out',
        stagger: 0.05,
        clearProps: 'transform,opacity',
      },
    )
  const message = $('textarea')
  const counter = message.previousElementSibling
  message.oninput = () =>
    (counter.dataset.count = message.value.length + ' / ' + message.maxLength)
  form.onreset = () => (counter.dataset.count = '')
  form.addEventListener(
    'invalid',
    (e) => {
      if (!reduced)
        gsap.fromTo(
          e.target.closest('.field'),
          { x: -5 },
          { x: 0, duration: 0.55, ease: 'power3.out', overwrite: true },
        )
    },
    true,
  )
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (submit.disabled) return
    const payload = Object.fromEntries(new FormData(form))
    if (!payload.mensagem.trim()) {
      feedback.textContent = tr(
        'Escreve uma mensagem.',
        'Please write a message.',
      )
      return
    }
    const selected = $('.topics input:checked + span')
    delete payload.assunto
    if (selected) {
      const prefix = '[' + selected.textContent + '] '
      payload.mensagem = prefix + payload.mensagem
      if (payload.mensagem.length > 3000) {
        feedback.textContent =
          tr('Encurta a mensagem para ', 'Shorten your message to ') +
          (3000 - prefix.length) +
          tr(' caracteres.', ' characters.')
        return
      }
    }
    submit.disabled = true
    feedback.textContent = tr('A enviar…', 'Sending…')
    try {
      const res = await fetch('/api/contacto', {
        signal: AbortSignal.timeout(12000),
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (res.status === 429) {
        feedback.textContent = tr(
          'Limite atingido. Tenta novamente mais tarde.',
          'Please try again later.',
        )
        return
      }
      if (!res.ok || !(await res.json()).ok) throw Error()
      form.reset()
      feedback.textContent = tr(
        'Mensagem recebida. Obrigado!',
        'Message received. Thank you!',
      )
      if (!reduced) {
        fly()
        gsap.fromTo(
          feedback,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.65 },
        )
        gsap.fromTo(
          'form b',
          { x: 0, y: 0, opacity: 1 },
          { x: 30, y: -30, opacity: 0, duration: 0.45, yoyo: true, repeat: 1 },
        )
      }
    } catch {
      feedback.textContent = tr(
        'Não foi possível guardar a mensagem. Tenta novamente.',
        'Unable to save your message. Please try again.',
      )
    } finally {
      submit.disabled = false
    }
  }
}
