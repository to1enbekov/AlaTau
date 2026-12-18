import { it, expect } from 'vitest'
import { warnings } from '../src/trail/separation'
import { tracks, onTrack } from '../src/trail/tracks'
it('detects separation and route deviation only during a hike', () => {
  const group = {
    id: 1,
    leader: 'a',
    starts_at: new Date(0),
    deadline: new Date(Date.now() + 50000),
    track: 'furmanov',
    threshold: 300,
  }
  const state = {
    groups: [group],
    members: [],
    positions: [
      { user_id: 'a', ...onTrack(tracks[0], 0) },
      { user_id: 'b', ...onTrack(tracks[0], 1) },
    ],
  }
  expect(warnings(state)[0].why).toBe('split')
  state.positions = [{ user_id: 'a', lon: 77, lat: 43 }]
  expect(warnings(state)[0].why).toBe('offTrail')
  group.returned_at = new Date()
  expect(warnings(state)).toEqual([])
})
