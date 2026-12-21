import { useEffect, useState } from 'react'

export function useWalk(trackId) {
  const [reading, setReading] = useState(null)
  useEffect(() => {
    if (!trackId || !navigator.geolocation) return
    let active = true
    const id = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (!active) return
        const { longitude: lon, latitude: lat, accuracy, heading } = coords
        setReading({
          trackId,
          position: { lon, lat, accuracy, heading },
        })
      },
      (error) => {
        if (active) setReading({ trackId, error: error.code === 1 ? 'gpsError' : 'gpsWait' })
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 },
    )
    return () => {
      active = false
      navigator.geolocation.clearWatch(id)
    }
  }, [trackId])
  return reading?.trackId === trackId ? reading : null
}
