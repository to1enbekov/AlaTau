import { deadlines } from './native'
import { forget, pending, purge } from './outbox'
import { get, isMine, remote, uid, unwrap } from './state'
async function subscription() {
  const reg = await navigator.serviceWorker?.getRegistration()
  return reg?.pushManager?.getSubscription()
}
export async function logout() {
  const db = remote()
  const sub = await subscription()
  if (sub) {
    await unwrap(db.from('push_subscriptions').delete().eq('endpoint', sub.endpoint))
    await sub.unsubscribe()
  }
  await deadlines([])
  await purge(uid())
  await db.auth.signOut()
  location.replace('/')
}
// Returns 'sos' or 'hike' when the account cannot be deleted yet. The server checks the same again.
export async function deletionBlock() {
  const queue = await pending(uid())
  if (get().sos.some((x) => isMine(x) && !x.cancelled_at) || queue.some((x) => x.type === 'sos_events'))
    return 'sos'
  return get().groups.some((g) => g.leader === uid() && !g.returned_at) ? 'hike' : null
}
export async function deleteAccount() {
  const db = remote(),
    owner = uid()
  const { error } = await db.functions.invoke('account', { method: 'POST' })
  if (error) {
    const body = await error.context?.json?.().catch(() => null)
    if (body?.reason) return body.reason
    throw error
  }
  // The account is gone. A failure below must not look like a failed deletion.
  await Promise.allSettled([
    subscription().then((sub) => sub?.unsubscribe()),
    deadlines([]),
    forget(owner),
    db.auth.signOut({ scope: 'local' }),
  ])
  location.replace('/')
}
