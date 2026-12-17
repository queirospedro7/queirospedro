import { createApp } from './app.js'
const port = Number(process.env.PORT || 3000)
const server = createApp().listen(port, '127.0.0.1', () =>
  console.log('Pedro Queirós · http://127.0.0.1:' + port),
)
server.requestTimeout = 15000
server.headersTimeout = 10000
