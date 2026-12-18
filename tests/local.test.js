import { expect, it, vi } from 'vitest'
import { updateLocal } from '../src/trail/local'
import { get } from '../src/trail/state'
import { saveSnapshot } from '../src/trail/outbox'

vi.mock('../src/trail/state', () => {
  let state = { checks: [], messages: [], reports: [] }
  return {
    remote: () => null,
    uid: () => 'local',
    get: () => state,
    set: (patch) => {
      state = { ...state, ...patch }
    },
  }
})
vi.mock('../src/trail/outbox', () => ({ saveSnapshot: vi.fn() }))

it('publishes only committed check-ins, preserves concurrent writes and recovers after a write failure', async () => {
  let release
  saveSnapshot.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        release = resolve
      }),
  )
  const first = updateLocal((s) => ({ checks: [...s.checks, 1] }))
  const second = updateLocal((s) => ({ checks: [...s.checks, 2] }))
  await Promise.resolve()
  expect(get().checks).toEqual([])
  release()
  await Promise.all([first, second])
  expect(get().checks).toEqual([1, 2])
  saveSnapshot.mockRejectedValueOnce(Error('quota'))
  await expect(updateLocal(() => ({ checks: [] }))).rejects.toThrow('quota')
  expect(get().checks).toEqual([1, 2])
  await updateLocal(() => ({ messages: ['ok'] }))
  expect(saveSnapshot).toHaveBeenLastCalledWith(
    'local',
    expect.objectContaining({ checks: [1, 2], messages: ['ok'] }),
  )
})
