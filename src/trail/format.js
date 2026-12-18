export const zone = 'Asia/Almaty'
const lang = () => (typeof document === 'undefined' ? 'ru' : document.documentElement.lang || 'ru')
export const locale = (l = lang()) => ({ ru: 'ru-RU', kk: 'kk-KZ', en: 'en-GB' })[l] || 'ru-RU'
export const number = (n, digits = 1, l) =>
  new Intl.NumberFormat(locale(l), { maximumFractionDigits: digits, useGrouping: 'always' })
    .formatToParts(n)
    .map(({ type, value }) =>
      locale(l) === 'en-GB' ? value : type === 'group' ? '\u00a0' : type === 'decimal' ? ',' : value,
    )
    .join('')
    .replace(/^(\d)(\d{3})(?=,|$)/, locale(l) === 'en-GB' ? '$1,$2' : '$1\u00a0$2')
const units = {
  m: ['м', 'м', 'm'],
  km: ['км', 'км', 'km'],
  h: ['ч', 'сағ', 'h'],
  min: ['мин', 'мин', 'min'],
  s: ['с', 'с', 's'],
  mm: ['мм', 'мм', 'mm'],
  cm: ['см', 'см', 'cm'],
  speed: ['км/ч', 'км/сағ', 'km/h'],
  MB: ['МБ', 'МБ', 'MB'],
  KB: ['КБ', 'КБ', 'KB'],
}
export function measure(value, key = 'm', digits = 1, l = lang()) {
  return number(value, digits, l) + ' ' + units[key][['ru', 'kk', 'en'].indexOf(l)]
}
export const lengthLabel = (n) => (n >= 1000 ? measure(n / 1000, 'km') : measure(Math.round(n)))
const stamp = (v, opts, l) =>
  new Intl.DateTimeFormat(locale(l), { timeZone: zone, hourCycle: 'h23', ...opts }).format(new Date(v))
export const clock = (v, l) => stamp(v, { hour: '2-digit', minute: '2-digit' }, l)
// Some Chromium builds expose M01…M12 in the Kazakh short month style.
const kkMonths = 'қаң ақп нау сәу мам мау шіл там қыр қаз қар жел'.split(' ')
export function day(v, l = lang()) {
  if (l === 'kk')
    return stamp(v, { day: 'numeric' }, l) + ' ' + kkMonths[Number(stamp(v, { month: 'numeric' }, l)) - 1]
  return stamp(v, { month: 'short', day: 'numeric' }, l)
}
export const dateTime = (v, l) => day(v, l) + ' · ' + clock(v, l)
export const dateOnly = (v, l = lang()) =>
  l === 'kk' ? day(v, l) + ' ' + stamp(v, { year: 'numeric' }, l) : stamp(v, { dateStyle: 'medium' }, l)
export function ago(v, now = Date.now(), l = lang()) {
  const minutes = Math.max(0, Math.floor((now - new Date(v).getTime()) / 60000))
  if (minutes >= 1440) return dateTime(v, l)
  if (!minutes) return { ru: 'только что', kk: 'жаңа ғана', en: 'just now' }[l]
  const n = minutes < 60 ? measure(minutes, 'min', 0, l) : measure(Math.floor(minutes / 60), 'h', 0, l)
  return n + ' ' + { ru: 'назад', kk: 'бұрын', en: 'ago' }[l]
}
export const wallTime = (ms) => new Date(ms + 5 * 36e5).toISOString().slice(0, 16)
export const parseWall = (value) => Date.parse(value + '+05:00')
