import { createServer, type AddressInfo, type Socket } from 'node:net'
import { expect, it, vi } from 'vitest'

/** Takes every mail. A connection that has been cut off stays open but never answers again. `atEnd` replaces the yes to a mail. */
function mailServer(atEnd = (socket: Socket) => { socket.write('250 ok\r\n') }, atData = '354 go\r\n') {
  const cutOff = new Set<Socket>()
  const open = new Set<Socket>()
  const server = createServer(socket => {
    open.add(socket)
    let text = false
    socket.on('error', () => {}).write('220 test\r\n')
    socket.on('data', data => {
      if (cutOff.has(socket)) return
      for (const line of data.toString().split('\r\n').slice(0, -1)) {
        if (text && line !== '.') continue
        if (text) atEnd(socket)
        else socket.write(/^DATA/i.test(line) ? atData : '250 ok\r\n')
        text = /^DATA/i.test(line)
      }
    })
  })
  return { server, cutAll: () => open.forEach(socket => cutOff.add(socket)), stop: () => { open.forEach(socket => socket.destroy()); server.close() } }
}

async function connect({ server }: ReturnType<typeof mailServer>) {
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  vi.resetModules()
  vi.stubEnv('EMAIL_HOST', '127.0.0.1')
  vi.stubEnv('EMAIL_PORT', String((server.address() as AddressInfo).port))
  return import('@/lib/email')
}
const mail = { to: 'a@example.com', subject: 'Hej', text: 'Hej' }

it.each([
  ['hangs up when it has the mail', mailServer(socket => socket.destroy()), 'unknown'],
  ['closes politely when it has the mail', mailServer(socket => socket.end()), 'unknown'],
  ['says no when it has the mail', mailServer(socket => socket.write('451 later\r\n')), 'failed'],
  ['says no before it has the mail', mailServer(undefined, '451 later\r\n'), 'failed'],
  ['hangs up before it has the mail', mailServer(undefined, ''), 'failed'],
])('knows what became of a mail when the server %s', async (name, server, result) => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const { sendEmail, openPool } = await connect(server)
  const pool = openPool()
  const answers = Promise.all([sendEmail(mail), sendEmail(mail, pool)])
  if (name === 'hangs up before it has the mail') setTimeout(server.stop, 300)
  expect(await answers).toEqual([result, result])
  pool.close()
  server.stop()
})

it('sends the next form at once, although the last connection to the mail server has died', async () => {
  const server = mailServer()
  const { sendEmail } = await connect(server)

  expect(await sendEmail(mail)).toBe('sent')
  server.cutAll()
  // The form in the browser gives up after ten seconds.
  expect(await Promise.race([sendEmail(mail), new Promise(resolve => setTimeout(resolve, 2000, 'too slow'))])).toBe('sent')
  server.stop()
})
