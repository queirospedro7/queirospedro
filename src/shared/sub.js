import '@fontsource-variable/manrope'
import './style.css'
import { all, language, initial } from './motion'

export function setupPage(onTranslate) {
  function translate(code) {
    language(code)
    onTranslate?.()
  }
  translate(initial)
  for (const button of all('.language button'))
    button.onclick = () => translate(button.lang)
}
