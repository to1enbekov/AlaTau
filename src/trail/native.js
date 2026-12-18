import i18n from '../i18n'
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
    throw Error(i18n.t('needPermission'))
  const plugin = registerPlugin('BackgroundGeolocation')
  const id = await plugin.addWatcher(
    {
      backgroundTitle: 'AlaTau · GPS',
      backgroundMessage: i18n.t('trackingNotice'),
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

let pending = Promise.resolve()
export function deadlines(groups) {
  if (!native) return
  // Serialise cancellations and replacements when Realtime sends several events together.
  pending = pending
    .catch(() => {})
    .then(async () => {
      const { LocalNotifications: local } = await import('@capacitor/local-notifications')
      const { notifications } = await local.getPending()
      const old = notifications.filter((n) => n.extra?.kind === 'return').map(({ id }) => ({ id }))
      if (old.length) await local.cancel({ notifications: old })
      if ((await local.checkPermissions()).display !== 'granted') return
      const upcoming = groups
        .filter((g) => !g.returned_at && Date.parse(g.deadline) > Date.now())
        .map((g, i) => ({
          id: 21000 + i,
          title: 'AlaTau · ' + i18n.t('returnTime'),
          body: g.title + ' · ' + i18n.t('returnReminder'),
          schedule: { at: new Date(g.deadline), allowWhileIdle: true },
          extra: { kind: 'return' },
        }))
      if (upcoming.length) await local.schedule({ notifications: upcoming })
    })
  return pending
}
