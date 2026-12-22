import { useSyncExternalStore } from 'react'
import { supabase as db } from '../lib/supabase'
import i18n from '../i18n'
import { examples } from './examples'
const listeners = new Set()
const initial = {
  reports: db || sessionStorage.getItem('demo') === '1' ? [] : examples(),
  alerts: [],
  groups: [],
  members: [],
  positions: [],
  messages: [],
  checks: [],
  points: [],
  sos: [],
  contacts: [],
  profile: {},
  medical: {},
  gps: null,
  role: false,
  trackId: localStorage.getItem('track') || 'furmanov',
  queue: [],
  history: [],
  listings: [],
  returns: [],
  requests: [],
  selected: null,
  toast: '',
  network: navigator.onLine,
  updated: null,
  realtime: false,
}
let state = { ...initial, demo: sessionStorage.getItem('demo') === '1' }
export const get = () => state
export function set(values) {
  state = { ...state, ...values }
  listeners.forEach((fn) => fn())
}
function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export function useTrail() {
  return useSyncExternalStore(subscribe, get)
}
export const remote = () => (db && !state.demo ? db : null)
export const uid = () => (state.demo ? 'me' : state.userId || 'local')
// The server marks the author's own reports. Local and demo rows still carry the id.
export const isMine = (report) => report.mine ?? report.user_id === uid()
export const now = () => new Date(state.demo && state.demoTime ? state.demoTime : Date.now()).toISOString()
export function selectTrack(trackId) {
  localStorage.setItem('track', trackId)
  set({ trackId })
}
let clear
export function notify(toast) {
  set({ toast })
  clearTimeout(clear)
  clear = setTimeout(() => set({ toast: '' }), 4800)
}
export async function unwrap(query) {
  const { data, error } = await query
  if (error) throw error
  return data
}
export async function attempt(fn) {
  try {
    return await fn()
  } catch (e) {
    notify(e.message || String(e))
  }
}
export function locate() {
  if (state.demo && !state.positions.length) return Promise.reject(Error(i18n.t('gpsError')))
  if (state.demo && state.positions.length) {
    const p = state.positions.find((p) => p.user_id === 'me') || state.positions[0]
    return Promise.resolve({ ...p, accuracy: 8 })
  }
  return new Promise((resolve, reject) => {
    let done = false
    const fail = () => {
      done = true
      clearTimeout(timer)
      reject(new Error(i18n.t('gpsError')))
    }
    const timer = setTimeout(fail, 7500)
    if (!navigator.geolocation) return fail()
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => {
        if (done) return
        clearTimeout(timer)
        const gps = {
          lon: c.longitude,
          lat: c.latitude,
          accuracy: c.accuracy,
          altitude: c.altitude,
          heading: c.heading,
          updated_at: now(),
        }
        set({ gps })
        resolve(gps)
      },
      fail,
      { enableHighAccuracy: true, timeout: 7500, maximumAge: 15000 },
    )
  })
}
export function resetSession(userId) {
  if (state.recording !== undefined) navigator.geolocation?.clearWatch(state.recording)
  state = {
    ...initial,
    trackId: localStorage.getItem('track') || initial.trackId,
    userId,
    demo: false,
    network: navigator.onLine,
  }
  listeners.forEach((fn) => fn())
}
export { demoMode } from './links'
