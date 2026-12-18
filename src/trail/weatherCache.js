import { openDB } from 'idb'
const cache = () =>
  openDB('trail-weather', 1, {
    upgrade(db) {
      db.createObjectStore('rows')
    },
  })
export const get = async (k) => (await cache()).get('rows', k)
export const set = async (k, v) => (await cache()).put('rows', v, k)
