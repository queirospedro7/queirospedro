import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, unlink, rmdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { createApp, validate } from '../server/app.js'
const valid = {
  nome: 'Pedro',
  email: 'teste@example.com',
  mensagem: 'Teste local.',
}
test('Validação de campos obrigatórios e comprimentos', () => {
  assert.deepEqual(validate(valid), valid)
  for (const change of [
    { nome: ' ' },
    { email: 'teste' },
    { mensagem: 'a'.repeat(3001) },
    { extra: 'campo' },
  ]) {
    assert.equal(validate({ ...valid, ...change }), null)
  }
})
test('Contacto com armazenamento isolado e limite por endereço', async (t) => {
  const folder = await mkdtemp(join(tmpdir(), 'queiros-'))
  const file = join(folder, 'contactos.jsonl')
  const server = createApp({ folder, origin: '' }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(async () => {
    server.close()
    await unlink(file).catch(() => {})
    await rmdir(folder)
  })
  const origin = 'http://127.0.0.1:' + server.address().port
  const post = (data, headers = {}) =>
    fetch(origin + '/api/contacto', {
      method: 'POST',
      headers: { origin, 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(data),
    })
  assert.equal(
    (await post(valid, { origin: 'https://example.com' })).status,
    403,
  )
  assert.equal(
    (await post(valid, { 'Content-Type': 'text/plain' })).status,
    415,
  )
  assert.equal((await post({ mensagem: 'a'.repeat(17000) })).status, 413)
  for (let i = 0; i < 3; i++) assert.equal((await post({})).status, 422)
  const response = await post(valid)
  assert.equal(response.status, 201)
  assert.match(
    response.headers.get('content-security-policy'),
    /frame-ancestors 'none'/,
  )
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal((await post(valid)).status, 429)
  assert.equal(
    JSON.parse(await readFile(file, 'utf8')).mensagem,
    valid.mensagem,
  )
})
