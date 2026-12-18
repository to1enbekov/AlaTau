export const appOrigin = window.Capacitor?.isNativePlatform?.()
  ? 'https://alatau-diploma-nurdos.vercel.app'
  : location.origin
