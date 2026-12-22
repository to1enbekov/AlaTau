import { supabase } from '../lib/supabase'
import { appOrigin } from './links'
import { remote, unwrap, set } from './state'
// The token sits after `#`, so browsers never send it to the hosting or in a Referer header.
export const watchURL = (token) => appOrigin + '/watch#' + token
export const hikeStatus = async (code) => unwrap(supabase.rpc('hike_status', { code }))
export async function createLink(gid) {
  const { token } = await unwrap(
    remote().from('hike_watch').insert({ group_id: gid }).select('token').single(),
  )
  set({ watch: token })
}
export async function removeLink(gid) {
  await unwrap(remote().from('hike_watch').delete().eq('group_id', gid))
  set({ watch: null })
}
