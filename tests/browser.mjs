import { chromium } from 'playwright'
import { createApp } from '../server/app.js'
import { once } from 'node:events'
import { mkdtemp, readFile, unlink, rmdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const folder = await mkdtemp(join(tmpdir(), 'pq-ui-'))
const server = createApp({ folder, origin: '' }).listen(0, '127.0.0.1')
await once(server, 'listening')
const origin = 'http://127.0.0.1:' + server.address().port
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'msedge',
  args: ['--enable-unsafe-swiftshader'],
})
const issues = []
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 800 } })
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('404 (Not Found)'))
      issues.push(m.text().slice(0, 200))
  })
  page.setDefaultTimeout(8000)
  await page.goto(origin)
  async function checkOpening() {
    await page.waitForFunction(() => {
      const path = document.querySelector('.openingMark path')
      if (!path || scrollY !== 0) return false
      const stroke = parseFloat(getComputedStyle(path).strokeDashoffset)
      return (
        stroke > 0 &&
        stroke < 1 &&
        getComputedStyle(document.querySelector('.opening')).opacity === '1'
      )
    })
    await page.waitForSelector('body.ready:not(.entering)')
  }
  await checkOpening()
  await page.evaluate(() => {
    history.replaceState(null, '', '/#inicio')
    scrollTo(0, 800)
  })
  await page.waitForFunction(() => scrollY > 700)
  await page.reload()
  await checkOpening()
  await page.evaluate(() => history.replaceState(null, '', '/'))
  await page.waitForFunction(() => document.querySelector('canvas').width > 500)
  await page.waitForSelector('body.ready:not(.entering)')
  assert.equal(await page.locator('.openingMark').count(), 0)
  await page.click('.brand')
  await page.locator('.openingMark path').first().waitFor({ state: 'attached' })
  await page.keyboard.press('Escape')
  await page.locator('.openingMark').waitFor({ state: 'detached' })
  await page.waitForTimeout(1600)
  assert.equal(await page.locator('.fallback').count(), 0)
  assert.equal(
    await page.locator('header [aria-expanded],.reelLink').count(),
    0,
  )
  await page.click('.themeSwitch')
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark')
  await page.reload()
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark')
  await page.click('.themeSwitch')
  assert.deepEqual(await page.locator('#statement p').allTextContents(), [
    'Dá forma',
    'às tuas ideias.',
  ])
  assert.equal(await page.locator('.workIndex h2').innerText(), 'Projetos')
  await page.click('.language button[lang=en]')
  assert.equal(await page.locator('.workIndex h2').innerText(), 'Projects')
  assert.equal(await page.locator('#inicio .role, #sound, audio').count(), 0)
  await page.click('.language button[lang=pt]')
  await page.evaluate(() =>
    window.scrollTo({
      top: document.getElementById('inicio').offsetHeight * 0.53,
      behavior: 'instant',
    }),
  )
  await page.waitForTimeout(1400)
  assert.equal(await page.locator('.opening').evaluate((el) => el.inert), true)
  if (process.env.VERIFY_CAPTURE)
    await page.screenshot({ path: 'test-results/travessia.jpg', quality: 94 })
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await page.waitForTimeout(1400)
  assert.equal(await page.locator('.opening').evaluate((el) => el.inert), false)
  if (process.env.VERIFY_CAPTURE)
    await page.screenshot({ path: 'test-results/preview.jpg', quality: 94 })
  await page.mouse.wheel(0, 220)
  await page.waitForTimeout(1100)
  if (process.env.VERIFY_CAPTURE)
    await page.screenshot({ path: 'test-results/morph.jpg' })
  await page.click('nav a[href="#projetos"]')
  await page.waitForFunction(
    () => Math.abs(scrollY - document.querySelector('#projetos').offsetTop) < 4,
  )
  assert.deepEqual(
    await page
      .locator('main > section')
      .evaluateAll((nodes) => nodes.map((el) => el.id)),
    ['inicio', 'sobre', 'projetos', 'processo', 'redes'],
  )
  assert.doesNotMatch(
    await page.locator('.chapters').textContent(),
    /NEXO|Pace|Orbi/i,
  )
  assert.equal(await page.locator('.socialIndex').count(), 0)
  const cases = page.locator('.caseStudy')
  assert.equal(await cases.count(), 3)
  const tops = await cases.evaluateAll((els) =>
    els.map((el) => el.getBoundingClientRect().top),
  )
  assert.ok(tops[0] < tops[1] && tops[1] < tops[2])
  await page.mouse.wheel(0, 170)
  await page.waitForTimeout(1400)
  assert.ok(
    Math.abs((await page.locator('#projetos').boundingBox()).y + 170) < 5,
  )
  // Scrolling through projects must not render the hidden WebGL backdrop.
  const hiddenClears = await page.evaluate(async () => {
    const gl = document
      .querySelector('#environment canvas')
      .getContext('webgl2')
    const clear = gl.clear
    let count = 0
    gl.clear = function (...args) {
      count++
      return clear.apply(this, args)
    }
    try {
      for (const step of [10, 10, -10, -10]) {
        scrollBy(0, step)
        await new Promise(requestAnimationFrame)
      }
      return count
    } finally {
      gl.clear = clear
    }
  })
  assert.equal(hiddenClears, 0)
  const cover = cases.first().locator('.poster')
  const mask = await cover.evaluate((el) => el.style.clipPath)
  await page.evaluate(() =>
    window.scrollTo(
      0,
      document.querySelector('.cinema').getBoundingClientRect().top +
        scrollY +
        innerHeight * 0.63,
    ),
  )
  await page.waitForFunction(
    () =>
      document.querySelector('.poster').style.getPropertyValue('--focus') ===
      '1',
  )
  await page.waitForFunction((old) => {
    const el = document.querySelector('.poster')
    return (
      el.style.clipPath !== old && getComputedStyle(el).clipPath === 'inset(0%)'
    )
  }, mask)
  await cases.first().locator('.screenShot').first().click()
  assert.equal(await page.locator('.count').innerText(), '02 / 03')
  await page.click('#close')
  for (let i = 1; i <= 3; i++) {
    await page.evaluate(() =>
      scrollTo(0, document.querySelector('#projetos').offsetTop),
    )
    await page
      .locator('.tabs button')
      .nth(i - 1)
      .click()
    await page.waitForFunction(
      (i) =>
        Math.abs(
          document.querySelectorAll('.caseStudy')[i - 1].getBoundingClientRect()
            .top -
            innerHeight * 0.16,
        ) <
        innerHeight * 0.24,
      i,
    )
    await page.waitForTimeout(950)
    await cases
      .nth(i - 1)
      .locator('.inspect')
      .click()
    assert.equal(
      await page.locator('dialog article h2').innerText(),
      ['NEXO', 'Pace', 'Orbi'][i - 1],
    )
    assert.ok(
      page.url().includes('/projetos/' + ['nexo', 'pace', 'orbi'][i - 1] + '/'),
    )
    await page.click('.thumbs button:nth-child(3)')
    assert.equal(await page.locator('.count').innerText(), '03 / 03')
    await page.click('.frame')
    assert.equal(await page.locator('dialog article').isVisible(), false)
    await page.keyboard.press('Escape')
    await page.click('.thumbs button:first-child')
    assert.equal(await page.locator('.count').innerText(), '01 / 03')
    if (i === 1) {
      await page.click('.next')
      assert.equal(await page.locator('.count').innerText(), '02 / 03')
      await page.keyboard.press('ArrowRight')
      assert.equal(await page.locator('.count').innerText(), '03 / 03')
      await page.click('.prev')
      assert.equal(await page.locator('.legend').textContent(), 'O catálogo')
      await page.click('dialog .more')
      assert.equal(
        await page.locator('dialog article h2').textContent(),
        'Pace',
      )
      assert.equal(await page.locator('.count').innerText(), '01 / 03')
      await page.waitForFunction(
        () => document.querySelector('.mast img').naturalWidth > 0,
      )
    }
    await page.click('#close')
  }
  await page.click('nav a[href="#processo"]')
  await page.waitForFunction(
    () => Math.abs(scrollY - document.querySelector('#processo').offsetTop) < 4,
  )
  for (const i of [2, 3]) {
    await page.click('.markers button:nth-child(' + i + ')')
    await page.waitForFunction(
      (i) =>
        document
          .querySelector('.markers button:nth-child(' + i + ')')
          .getAttribute('aria-current') === 'true',
      i,
    )
    await page.waitForTimeout(700)
  }
  await page.click('nav a[href="#sobre"]')
  await page.waitForFunction(
    () => Math.abs(scrollY - document.querySelector('#sobre').offsetTop) < 4,
  )
  assert.doesNotMatch(await page.locator('body').innerText(), /Portugal/i)
  assert.equal(
    await page.locator('#sobre canvas,#sobre input,#sobre .specimen').count(),
    0,
  )
  assert.equal(
    await page.locator('#aboutTitle').getAttribute('aria-label'),
    'Pedro Queirós',
  )
  assert.equal(await page.locator('#sobre a[href="/contacto"]').count(), 1)
  assert.equal(await page.locator('#sobre .bioStory > p').count(), 3)
  await page.click('nav a[href="#redes"]')
  await page.waitForFunction(
    () => Math.abs(scrollY - document.querySelector('#redes').offsetTop) < 4,
  )
  await page.waitForFunction(
    () =>
      !document.documentElement.classList.contains('lenis-scrolling') &&
      Math.abs(scrollY - document.querySelector('#redes').offsetTop) < 4,
  )
  const links = page.locator('.socialTrack a')
  for (const i of [1, 2, 0]) {
    await links.nth(i).hover({ position: { x: 42, y: 40 } })
    await page.waitForFunction(
      (i) => document.querySelector('#redes').dataset.active === String(i),
      i,
    )
    assert.equal(await links.nth(i).getAttribute('aria-current'), 'true')
  }
  assert.equal(await page.locator('.brand').innerText(), '')
  assert.equal(await page.locator('footer a[href="/contacto"]').count(), 0)
  await page.waitForFunction(
    () => !document.documentElement.classList.contains('lenis-scrolling'),
  )
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  )
  await page.waitForFunction(
    () =>
      document.querySelector('.wordmark').getBoundingClientRect().top <
      innerHeight,
  )
  assert.equal(
    await page.locator('footer canvas').evaluate((el) => !!el.getContext('2d')),
    true,
  )
  await page.mouse.move(640, 690)
  await page.click('.folioRows button:nth-child(2)')
  assert.equal(await page.locator('dialog article h2').innerText(), 'Pace')
  await page.click('#close')
  await page.click('.processLinks button:nth-child(2)')
  await page.waitForFunction(
    () =>
      Math.abs(
        scrollY -
          document.querySelector('#processo').offsetTop -
          (document.querySelector('#processo').offsetHeight -
            document.querySelector('.studio').offsetHeight) /
            2,
      ) < 4,
  )
  await page.waitForFunction(
    () => !document.documentElement.classList.contains('lenis-scrolling'),
  )
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  )
  await page.click('.credits a')
  await page.waitForFunction(() => scrollY < 2)
  await page.click('nav > a[href="/contacto"]')
  await page.waitForTimeout(1400)
  await page.fill('input[name=nome]', 'Teste')
  await page.fill('input[name=email]', 'teste@example.com')
  await page.fill('textarea', 'Teste local')
  assert.equal(
    await page.locator('label:has(textarea) span').getAttribute('data-count'),
    '11 / 3000',
  )
  await page.click('form button')
  await page.getByText('Mensagem recebida. Obrigado!').waitFor()
  await page.locator('.flightStage').waitFor({ state: 'attached' })
  await page.locator('.flightStage').waitFor({ state: 'detached' })
  const data = JSON.parse(
    await readFile(join(folder, 'contactos.jsonl'), 'utf8'),
  )
  assert.equal(data.mensagem, 'Teste local')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(origin)
  await page.click('.explore')
  await page.waitForFunction(() => !document.getElementById('projetos').inert)
  assert.ok(await cases.first().locator('.inspect').isVisible())
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  )
  await cases.first().locator('.inspect').click()
  await page.locator('.frame').evaluate((frame) => {
    const point = (clientX) =>
      new Touch({ identifier: 1, target: frame, clientX, clientY: 210 })
    frame.dispatchEvent(
      new TouchEvent('touchstart', { bubbles: true, touches: [point(300)] }),
    )
    frame.dispatchEvent(
      new TouchEvent('touchend', {
        bubbles: true,
        changedTouches: [point(60)],
      }),
    )
  })
  assert.equal(await page.locator('.count').innerText(), '02 / 03')
  await page.click('.prev')
  await page.click('.next')
  assert.equal(await page.locator('.count').innerText(), '02 / 03')
  await page.click('.frame')
  assert.equal(await page.locator('dialog article').isVisible(), false)
  await page.click('#close')
  await page.waitForURL((url) => url.pathname === '/')
  for (const name of ['nexo', 'pace', 'orbi']) {
    const result = await page.goto(origin + '/projetos/' + name + '/?lang=en')
    assert.equal(result.status(), 200)
    await page.click('.exploreCase')
    await page.locator('.prototype button').nth(1).click()
    if (name === 'nexo')
      assert.equal(await page.locator('.blackboard strong').textContent(), 'Aa')
    if (name === 'pace')
      assert.equal(
        await page.locator('.prototype output').textContent(),
        '2 / 4',
      )
    if (name === 'orbi')
      assert.match(
        await page.locator('.prototype input').getAttribute('placeholder'),
        /DuckDuckGo/,
      )
    await page.click('#close')
    await page.waitForURL(origin + '/?lang=en#projetos')
  }
  await page.goto(origin + '/contacto?assunto=app')
  assert.equal(
    await page.locator('.topics input:checked').getAttribute('value'),
    'app',
  )
  const missing = await page.goto(origin + '/missing/deep')
  assert.equal(missing.status(), 404)
  assert.match(
    await page.locator('h1').innerText(),
    /404.*Página não encontrada/s,
  )
  assert.equal(await page.locator('.errorCode canvas').count(), 0)
  assert.equal(
    await page.locator('.zero').evaluate((el) => getComputedStyle(el).color),
    'rgb(18, 100, 239)',
  )
  assert.equal(await page.locator('nav a').getAttribute('href'), '/#projetos')
  await page.click('.language button[lang=en]')
  assert.match(await page.locator('h1').innerText(), /Page not found/)
  assert.equal(
    await page.locator('nav a').getAttribute('href'),
    '/?lang=en#projetos',
  )
  await page.click('.language button[lang=pt]')
  await page.click('.missing a')
  await page.waitForURL(origin + '/')
  assert.deepEqual(issues, [])
  console.log(
    'Estúdio 3D, projetos, navegação, formulário e versão móvel verificados.',
  )
} finally {
  console.log(issues.slice(0, 4))
  await browser.close()
  server.close()
  await unlink(join(folder, 'contactos.jsonl')).catch(() => {})
  await rmdir(folder)
}
