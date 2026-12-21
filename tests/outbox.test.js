import 'fake-indexeddb/auto'
import { it, expect } from 'vitest'
import { pending, drain, enqueue } from '../src/trail/outbox'
it('isolates accounts, retries with backoff and never duplicates a successful send', async () => {
  await enqueue('a', 'checkins', { id: 'a' })
  await enqueue('b', 'group_messages', { id: 'b' })
  const time = Date.now()
  await drain(
    'a',
    async () => {
      throw Error('offline')
    },
    time,
  )
  let sent = 0
  await drain('a', async () => sent++, time + 500)
  expect(sent).toBe(0)
  await drain('a', async () => sent++, time + 6000)
  await drain('a', async () => sent++, time + 7000)
  expect(sent).toBe(1)
  expect(await pending('b')).toHaveLength(1)
})
it('retains server rejections and orders cancellation after SOS', async () => {
  await enqueue('c', 'sos_events', { id: '1' })
  await enqueue('c', 'cancel', { id: '1' })
  const calls = []
  await drain('c', async (row) => {
    calls.push(row.type)
    throw { code: '42501', message: 'denied' }
  })
  expect(calls).toEqual(['sos_events'])
  expect((await pending('c'))[0].failed).toBe('denied')
})
it('stores a report photo as bytes and sends those bytes from the queue', async () => {
  const bytes = Uint8Array.of(0xff, 0xd8, 0xff, 0xd9)
  await enqueue('photo-author', 'report', { id: 'photo-report' }, new Blob([bytes], { type: 'image/jpeg' }))
  const [stored] = await pending('photo-author')
  expect(stored.photo).toBeInstanceOf(ArrayBuffer)
  await drain('photo-author', async (row) => {
    expect(new Uint8Array(row.photo)).toEqual(bytes)
  })
  expect(await pending('photo-author')).toHaveLength(0)
})
