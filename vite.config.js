import { projetos } from './src/content/portfolio.js'
import { createApp } from './server/app.js'
import { join } from 'node:path'
import { readFile, writeFile } from 'node:fs/promises'
import { brotliCompress, constants } from 'node:zlib'
import { promisify } from 'node:util'

const compress = promisify(brotliCompress)
export default {
  root: 'src',
  publicDir: '../public',
  appType: 'mpa',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    assetsInlineLimit: 0,
    rolldownOptions: {
      input: ['src/index.html', 'src/contacto.html', 'src/404.html'],
    },
  },
  server: { cors: false },
  preview: { cors: false },
  plugins: [
    {
      name: 'precompress-assets',
      apply: 'build',
      enforce: 'post',
      async writeBundle({ dir }, bundle) {
        await Promise.all(
          Object.values(bundle).map(async (file) => {
            if (!/^assets\/[^/]+\.(js|css)$/.test(file.fileName)) return
            const path = join(dir, file.fileName)
            const data = await readFile(path)
            const encoded = await compress(data, {
              params: { [constants.BROTLI_PARAM_QUALITY]: 9 },
            })
            await writeFile(path + '.br', encoded)
          }),
        )
      },
    },
    {
      name: 'project-pages',
      enforce: 'post',
      generateBundle(_, bundle) {
        const html = bundle['index.html'].source
        for (const p of projetos) {
          this.emitFile({
            type: 'asset',
            fileName: 'projetos/' + p.nome.toLowerCase() + '/index.html',
            source: html.replace(
              /<title>.*?<\/title>/,
              '<title>' + p.nome + ' — Pedro Queirós</title>',
            ),
          })
        }
      },
    },
    {
      name: 'contacto',
      configureServer(server) {
        server.middlewares.use(createApp({ dev: true }))
        server.middlewares.use(async (req, res, next) => {
          const path = req.url.split('?')[0]
          if (
            projetos.some(
              (p) => path === '/projetos/' + p.nome.toLowerCase() + '/',
            )
          ) {
            req.url = req.url.replace(path, '/index.html')
            return next()
          }
          if (path === '/contacto') {
            req.url = req.url.replace('/contacto', '/contacto.html')
            return next()
          }
          if (
            path === '/' ||
            path === '/index.html' ||
            path === '/contacto.html' ||
            !req.headers.accept?.includes('text/html')
          )
            return next()
          try {
            const html = await server.transformIndexHtml(
              '/404.html',
              await readFile('src/404.html', 'utf8'),
            )
            res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
            res.end(html)
          } catch (e) {
            next(e)
          }
        })
      },
      configurePreviewServer(server) {
        server.middlewares.use(createApp())
      },
    },
  ],
}
