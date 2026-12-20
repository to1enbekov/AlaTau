export const appOrigin = window.Capacitor?.isNativePlatform?.()
  ? 'https://alatau-diploma-nurdos.vercel.app'
  : location.origin

export function demoMode(enable, path = '/app') {
  sessionStorage.setItem('demo', enable ? '1' : '0')
  location.assign(enable ? path : '/')
}
