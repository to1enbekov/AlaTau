export function dms(value, lat) {
  const seconds = Math.round(Math.abs(value) * 3600)
  return (
    Math.floor(seconds / 3600) +
    '° ' +
    Math.floor((seconds / 60) % 60) +
    '′ ' +
    (seconds % 60) +
    '″ ' +
    (lat ? (value < 0 ? 'S' : 'N') : value < 0 ? 'W' : 'E')
  )
}
export const dd = (p) => (p ? p.lat.toFixed(6) + ', ' + p.lon.toFixed(6) : '—')
export const accuracy = (p) =>
  p
    ? [
        p.altitude != null ? Math.round(p.altitude) + ' m' : '',
        p.accuracy != null ? '±' + Math.ceil(p.accuracy) + ' m' : '',
      ]
        .filter(Boolean)
        .join(' · ')
    : ''
export const sms = (phone, body, ios) =>
  'sms:' + phone.replace(/[^+0-9]/g, '') + (ios ? '&' : '?') + 'body=' + encodeURIComponent(body)
