import { tr, reduced } from '../shared/motion'
import './story.css'

const stories = [
  [
    ['Da escolha à primeira aula.', 'From browsing to lesson one.'],
    [
      'Ao comparar cursos, quero ver o programa. Quando já estou a estudar, quero abrir a aula seguinte. No NEXO, a mesma lista serve os dois momentos.',
      'While comparing courses I want to see the syllabus. Once I’m studying I want the next lesson. In NEXO the same list works for both.',
    ],
    ['Escolhe uma aula para ver o conteúdo.', 'Choose a lesson to preview it.'],
    ['O programa como índice', 'The syllabus as an index'],
    [
      'Mantive o nome e a ordem das aulas visíveis enquanto o conteúdo muda. Assim é possível saltar para outra parte do curso sem voltar ao catálogo.',
      'Lesson names and order stay in view as the content changes. You can jump to another part of the course without returning to the catalogue.',
    ],
  ],
  [
    ['Onde é que fiquei?', 'Where was I?'],
    [
      'Uma lista que encolhe a cada tarefa concluída acaba por esconder o trabalho do dia. No Pace, quis manter esse registo à vista.',
      'A list that shrinks with every completed task ends up hiding the day’s work. In Pace I wanted to keep that record in view.',
    ],
    [
      'Marca as tarefas para acompanhar o dia.',
      'Check off tasks to track your day.',
    ],
    ['A mesma lista até ao fim do dia', 'One list for the whole day'],
    [
      'Uma tarefa riscada mantém a posição. O texto perde contraste e o contador avança. Se tocar na linha por engano, basta voltar a tocar.',
      'Checked tasks stay where they are. The text fades and the count moves forward. Tap the same row again to undo it.',
    ],
  ],
  [
    ['O espaço é da página.', 'Room for the page.'],
    [
      'Uso o navegador para chegar a outro sítio. Ao desenhar o Orbi, comecei pelo novo separador e reduzi as escolhas às que uso todos os dias.',
      'I open a browser to go somewhere else. For Orbi I started with the new tab and kept the choices I use every day.',
    ],
    [
      'Experimenta mudar de motor de pesquisa.',
      'Try switching search engines.',
    ],
    ['Uma barra, três motores', 'One bar, three engines'],
    [
      'A escolha do motor fica junto à pesquisa. Na demonstração, podes alternar entre as três opções sem perder o texto que escreveste.',
      'The engine selector sits beside the search field. In the demo you can switch between all three options without losing your text.',
    ],
  ],
]
function demo(el, index) {
  if (index === 0) {
    const lessons = [
      [
        tr('Estrutura', 'Structure'),
        '<main>',
        'HTML',
        tr(
          'Organiza o conteúdo da página.',
          'Organise the content of the page.',
        ),
      ],
      [
        tr('Tipografia', 'Typography'),
        'Aa',
        'CSS',
        tr(
          'Define o tamanho e o peso das letras.',
          'Set type size and weight.',
        ),
      ],
      [
        tr('Composição', 'Layout'),
        '▥',
        'Grid',
        tr(
          'Distribui os elementos em colunas.',
          'Arrange elements into columns.',
        ),
      ],
    ]
    el.innerHTML =
      '<div class="lessonList"><b>HTML & CSS</b></div><div class="blackboard" aria-live="polite"><small></small><strong></strong><span></span></div>'
    const list = el.firstChild,
      board = el.lastChild
    lessons.forEach(([title, symbol, topic, text], i) => {
      const b = document.createElement('button')
      b.textContent = '0' + (i + 1) + '   ' + title
      list.append(b)
      b.onclick = () => {
        list
          .querySelectorAll('button')
          .forEach((item) =>
            item.setAttribute('aria-pressed', String(item === b)),
          )
        board.firstChild.textContent = topic
        board.children[1].textContent = symbol
        board.lastChild.textContent = text
        if (!reduced)
          board.children[1].animate(
            [
              { opacity: 0, translate: '0 15%' },
              { opacity: 1, translate: '0 0' },
            ],
            { duration: 500 },
          )
      }
    })
    list.querySelector('button').click()
  } else if (index === 1) {
    el.innerHTML =
      '<div><b>' +
      tr('Hoje', 'Today') +
      '</b><output></output></div><progress max="4"></progress>'
    const tasks = tr(
      ['Correr', 'Rever os esboços', 'Testar a aplicação', 'Planear amanhã'],
      ['Run', 'Review sketches', 'Test the app', 'Plan tomorrow'],
    )
    tasks.forEach((text, i) => {
      const b = document.createElement('button')
      b.textContent = text
      b.setAttribute('aria-pressed', 'false')
      el.append(b)
      b.onclick = () => {
        b.setAttribute(
          'aria-pressed',
          String(b.getAttribute('aria-pressed') !== 'true'),
        )
        const n = el.querySelectorAll('[aria-pressed=true]').length
        el.querySelector('output').textContent = n + ' / ' + tasks.length
        el.querySelector('progress').value = n
      }
      if (!i) b.click()
    })
  } else {
    el.innerHTML =
      '<strong>Orbi</strong><div><span>⌕</span><input maxlength="80" autocomplete="off"></div><div class="engines"></div>'
    const input = el.querySelector('input')
    for (const name of ['Google', 'DuckDuckGo', 'Bing']) {
      const b = document.createElement('button')
      b.textContent = name
      el.lastChild.append(b)
      b.onclick = () => {
        el.querySelectorAll('button').forEach((item) =>
          item.setAttribute('aria-pressed', String(item === b)),
        )
        input.placeholder = tr('Pesquisar com ', 'Search with ') + name
        input.setAttribute('aria-label', input.placeholder)
      }
    }
    el.querySelector('button').click()
  }
}
export function story(dialog, index, p, next, advance) {
  const pages = document.createElement('section')
  pages.className = 'casePages'
  const [heading, intro, hint, decision, detail] = stories[index].map((pair) =>
    tr(...pair),
  )
  pages.innerHTML = `
 <div class="caseLead"><small>${p.area}</small><h3>${heading}</h3><p>${intro}</p></div>
 <div class="testBench"><img alt="" src="${p.imagens[0]}"><div class="prototype"></div><p>${tr('Protótipo', 'Prototype')} · ${hint}</p></div>
 <div class="caseBreak"><img src="${p.imagens[1]}" alt=""><div><h3>${decision}</h3><p>${detail}</p><a href="/contacto?assunto=${index === 0 ? 'site' : 'app'}${tr('', '&lang=en')}">${tr('Falar com o Pedro', 'Contact Pedro')} ↗</a></div></div>
 <button class="nextCase"><img src="${next.imagens[0]}" alt=""><small>${tr('Próximo projeto', 'Next project')}</small><strong>${next.nome} ↗</strong></button>`
  dialog.append(pages)
  pages.querySelector('.nextCase').onclick = advance
  demo(pages.querySelector('.prototype'), index)
  const bench = pages.querySelector('.testBench')
  const scroll = () => {
    const rect = bench.getBoundingClientRect()
    const t = Math.max(
      -1,
      Math.min(1, (rect.top + rect.height / 2 - innerHeight / 2) / innerHeight),
    )
    pages.style.setProperty('--tilt', t * 22 + 'deg')
    pages.style.setProperty('--parallax', t * 10 + '%')
  }
  if (!reduced) {
    dialog.addEventListener('scroll', scroll)
    scroll()
  }
  return () => {
    dialog.removeEventListener('scroll', scroll)
    pages.remove()
  }
}
