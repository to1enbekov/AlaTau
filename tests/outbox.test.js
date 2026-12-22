import 'fake-indexeddb/auto'
import { it, expect } from 'vitest'
import {
  pending,
  drain,
  enqueue,
  refused,
  forget,
  saveSnapshot,
  loadSnapshot,
  savePackage,
  packageFor,
} from '../src/trail/outbox'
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
it('keeps an SOS alive through a long outage and sends it as soon as the network returns', async () => {
  await enqueue('d', 'sos_events', { id: 'long' })
  const start = Date.now()
  for (let n = 0; n < 40; n++)
    await drain(
      'd',
      async () => {
        throw TypeError('Failed to fetch')
      },
      start + n * 16000,
    )
  const [row] = await pending('d')
  expect(row.failed).toBeNull()
  expect(row.attempts).toBe(40)
  let sent = 0
  await drain('d', async () => sent++, start + 39 * 16000 + 1, true)
  expect(sent).toBe(1)
})
it('separates a refusal from a temporary failure', () => {
  expect(refused(TypeError('Failed to fetch'))).toBe(false)
  expect(refused({ code: 'PGRST301', message: 'JWT expired' })).toBe(false)
  expect(refused({ code: '57014', message: 'timeout' })).toBe(false)
  expect(refused({ statusCode: '503' })).toBe(false)
  expect(refused({ code: '42501' })).toBe(true)
  expect(refused({ statusCode: '413' })).toBe(true)
  expect(refused({ code: 'P0001', message: 'rate limit' }, 'report')).toBe(true)
  expect(refused({ code: 'P0001', message: 'rate limit' }, 'group_messages')).toBe(false)
})
it('forgets a deleted account and keeps everyone else', async () => {
  for (const owner of ['gone', 'gone2']) {
    await enqueue(owner, 'report', { id: 'r' })
    await saveSnapshot(owner, { owner })
    await saveSnapshot('record:' + owner, { owner })
    await savePackage(owner + ':furmanov', { owner })
  }
  await forget('gone')
  for (const [owner, left] of [
    ['gone', false],
    ['gone2', true],
  ]) {
    expect((await pending(owner)).length).toBe(Number(left))
    expect(!!(await loadSnapshot(owner))).toBe(left)
    expect(!!(await loadSnapshot('record:' + owner))).toBe(left)
    expect(!!(await packageFor(owner + ':furmanov'))).toBe(left)
  }
})
