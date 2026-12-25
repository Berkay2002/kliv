import { createServer, type AddressInfo, type Socket } from 'node:net'
import { expect, it, vi } from 'vitest'

/** Takes every mail. A connection that has been cut off stays open but never answers again. */
function mailServer() {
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
        text = /^DATA/i.test(line)
        socket.write(text ? '354 go\r\n' : '250 ok\r\n')
      }
    })
  })
  return { server, cutAll: () => open.forEach(socket => cutOff.add(socket)), stop: () => { open.forEach(socket => socket.destroy()); server.close() } }
}

it('sends the next form at once, although the last connection to the mail server has died', async () => {
  const { server, cutAll, stop } = mailServer()
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  vi.stubEnv('EMAIL_HOST', '127.0.0.1')
  vi.stubEnv('EMAIL_PORT', String((server.address() as AddressInfo).port))
  const { sendEmail } = await import('@/lib/email')
  const mail = { to: 'a@example.com', subject: 'Hej', text: 'Hej' }

  expect(await sendEmail(mail)).toBe('sent')
  cutAll()
  // The form in the browser gives up after ten seconds.
  expect(await Promise.race([sendEmail(mail), new Promise(resolve => setTimeout(resolve, 2000, 'too slow'))])).toBe('sent')
  stop()
})
