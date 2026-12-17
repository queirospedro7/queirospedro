import express from 'express'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { appendFile, mkdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const defaultFolder = join(homedir(), '.pedro-queiros')
export function validate(data) {
  if (
    !data ||
    typeof data !== 'object' ||
    Array.isArray(data) ||
    Object.keys(data).length !== 3
  )
    return null
  const fields = ['nome', 'email', 'mensagem']
  if (
    !fields.every(
      (key) =>
        Object.hasOwn(data, key) &&
        typeof data[key] === 'string' &&
        data[key].trim(),
    )
  )
    return null
  const [nome, email, mensagem] = fields.map((key) => data[key].trim())
  if (nome.length > 100 || email.length > 254 || mensagem.length > 3000)
    return null
  if (/[\p{Cc}]/u.test(nome + email) || mensagem.includes('\0')) return null
  if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) return null
  return { nome, email, mensagem }
}

export function createApp({
  folder = defaultFolder,
  origin = process.env.PUBLIC_ORIGIN,
  dev = false,
} = {}) {
  const app = express()
  const allowed = origin ? new URL(origin).origin : null
  if (allowed && !/^https?:/.test(allowed))
    throw Error('PUBLIC_ORIGIN inválido')
  const secure = allowed?.startsWith('https://')
  app.disable('x-powered-by')
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: dev ? ["'self'", "'unsafe-inline'"] : ["'self'"],
          imgSrc: ["'self'", 'data:'],
          fontSrc: ["'self'"],
          connectSrc: dev
            ? ["'self'", 'ws://localhost:*', 'ws://127.0.0.1:*']
            : ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'none'"],
          formAction: ["'self'"],
          upgradeInsecureRequests: secure ? [] : null,
        },
      },
      strictTransportSecurity: secure
        ? { maxAge: 15552000, includeSubDomains: false }
        : false,
      referrerPolicy: { policy: 'no-referrer' },
    }),
  )
  app.use((req, res, next) => {
    res.set(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=()',
    )
    next()
  })
  const limit = rateLimit({
    windowMs: 600000,
    limit: 5,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { ok: false },
  })
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (req.method !== 'POST')
      return res.set('Allow', 'POST').status(405).json({ ok: false })
    const expected = allowed || 'http://' + req.get('host')
    if (
      req.get('origin') !== expected ||
      (req.get('sec-fetch-site') && req.get('sec-fetch-site') !== 'same-origin')
    )
      return res.status(403).json({ ok: false })
    if (!req.is('application/json')) return res.status(415).json({ ok: false })
    next()
  })
  app.post(
    '/api/contacto',
    limit,
    express.json({ limit: '16kb', inflate: false }),
    async (req, res) => {
      const data = validate(req.body)
      if (!data) return res.status(422).json({ ok: false })
      await mkdir(folder, { recursive: true, mode: 0o700 })
      await appendFile(
        join(folder, 'contactos.jsonl'),
        JSON.stringify({ data: new Date(), ...data }) + '\n',
        { mode: 0o600 },
      )
      res.status(201).json({ ok: true })
    },
  )
  app.use('/api', (req, res) => res.status(404).json({ ok: false }))
  if (!dev) {
    // Serve only the generated assets negotiated by the browser.
    app.get(/^\/assets\/([a-zA-Z0-9_-]+\.(js|css))$/, (req, res, next) => {
      res.vary('Accept-Encoding')
      if (req.acceptsEncodings('br', 'identity') !== 'br') return next()
      res.sendFile(
        req.params[0] + '.br',
        {
          root: join(dist, 'assets'),
          immutable: true,
          maxAge: '1y',
          headers: {
            'Content-Type':
              req.params[1] === 'js'
                ? 'text/javascript; charset=utf-8'
                : 'text/css; charset=utf-8',
            'Content-Encoding': 'br',
          },
        },
        (error) => {
          if (!error) return
          if (error.code === 'ENOENT') return next()
          next(error)
        },
      )
    })
    app.use(
      '/assets',
      express.static(join(dist, 'assets'), {
        immutable: true,
        maxAge: '1y',
        index: false,
      }),
    )
    app.get('/contacto', (req, res) =>
      res.sendFile(join(dist, 'contacto.html')),
    )
    app.get('/404.html', (req, res) =>
      res.status(404).sendFile(join(dist, '404.html')),
    )
    app.use(express.static(dist, { dotfiles: 'deny' }))
    app.use((req, res) => res.status(404).sendFile(join(dist, '404.html')))
  }
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err)
    res
      .status([400, 413, 415].includes(err.status) ? err.status : 500)
      .json({ ok: false })
  })
  return app
}
