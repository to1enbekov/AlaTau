import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { CacheFirst } from 'workbox-strategies'
import { ExpirationPlugin } from 'workbox-expiration'
import { clientsClaim } from 'workbox-core'
self.addEventListener('push', (event) => {
  const { body } = event.data?.json() || {}
  if (body)
    event.waitUntil(
      self.registration.showNotification('AlaTau', {
        body,
        icon: '/icon-192.png',
        data: { path: body.includes('SOS') ? '/app/sos' : '/app/group' },
      }),
    )
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(self.clients.openWindow(event.notification.data.path))
})
self.addEventListener('sync', (event) => {
  if (event.tag === 'trail-outbox')
    event.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
        if (!windows.length) throw Error('Waiting for authenticated client')
        windows.forEach((w) => w.postMessage('retry'))
      }),
    )
})
registerRoute(
  ({ url }) =>
    url.hostname === 's3.amazonaws.com' && url.pathname.startsWith('/elevation-tiles-prod/terrarium/'),
  async ({ request }) => (await caches.match(request)) || fetch(request),
)
self.skipWaiting()
clientsClaim()
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
registerRoute(
  ({ url, sameOrigin }) =>
    sameOrigin &&
    /^\/(assets\/.*\.(js|css)|relief\.bin|art\/.*\.svg|preview\/.*\.webp|ridge\.webp)$/.test(url.pathname),
  new CacheFirst({
    cacheName: 'alatau-static-v4',
    plugins: [new ExpirationPlugin({ maxEntries: 65, maxAgeSeconds: 2592000 })],
  }),
)
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html')))
