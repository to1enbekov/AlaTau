import { Capacitor, registerPlugin } from '@capacitor/core'
export const native = Capacitor.isNativePlatform()
export async function vibrateSOS() {
  if (!native) return navigator.vibrate?.([200, 80, 200])
  const { Haptics, NotificationType } = await import('@capacitor/haptics')
  await Haptics.notification({ type: NotificationType.Warning })
}
export async function watchAndroid(update, onError) {
  const { LocalNotifications } = await import('@capacitor/local-notifications')
  if ((await LocalNotifications.requestPermissions()).display !== 'granted')
    throw Error('Нужно разрешение на уведомления')
  const plugin = registerPlugin('BackgroundGeolocation')
  const id = await plugin.addWatcher(
    {
      backgroundTitle: 'AlaTau · GPS',
      backgroundMessage: 'Позиция доступна группе. Отключить в разделе «Группа».',
      requestPermissions: true,
      stale: false,
      distanceFilter: 30,
    },
    (p, error) => {
      if (error) return onError(error)
      if (p)
        update({
          lat: p.latitude,
          lon: p.longitude,
          heading: p.bearing,
          altitude: p.altitude,
          accuracy: p.accuracy,
          updated_at: new Date().toISOString(),
        })
    },
  )
  return () => plugin.removeWatcher({ id })
}
export async function nativeAlert(body) {
  if (!native || !body) return
  const { LocalNotifications } = await import('@capacitor/local-notifications')
  if ((await LocalNotifications.checkPermissions()).display === 'granted')
    await LocalNotifications.schedule({ notifications: [{ id: 11201, title: 'AlaTau', body }] })
}
