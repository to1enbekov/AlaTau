import { App } from '@capacitor/app'
import { appOrigin } from '../trail/links'
import { supabase } from './supabase'
let handled
async function receive({ url }) {
  const u = new URL(url)
  const code = u.searchParams.get('code')
  if (
    !supabase ||
    !code ||
    code === handled ||
    u.origin !== appOrigin ||
    u.pathname !== '/app/profile/native'
  )
    return
  handled = code
  // PKCE binds the one-time code to the sign-in started on this device.
  const { error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) handled = undefined
  sessionStorage.removeItem('demo')
  location.replace('/app/profile' + (error ? '?auth=expired' : ''))
}
export async function listen() {
  await App.addListener('appUrlOpen', receive)
  const launch = await App.getLaunchUrl()
  if (launch) await receive(launch)
}
