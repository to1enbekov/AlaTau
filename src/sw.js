import {precacheAndRoute,cleanupOutdatedCaches,createHandlerBoundToURL} from 'workbox-precaching'
import {NavigationRoute,registerRoute} from 'workbox-routing'
import {clientsClaim} from 'workbox-core'
self.addEventListener('push',event=>{
 const {body}=event.data?.json()||{}
 if(body)event.waitUntil(self.registration.showNotification('AlaTau',{body,icon:'/icon-192.png',data:{path:body.includes('SOS')?'/app/sos':'/app'}}))
})
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil(self.clients.openWindow(event.notification.data.path))})
self.skipWaiting()
clientsClaim()
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html')))
