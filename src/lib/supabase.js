import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.MODE === 'offline' ? undefined : import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()
export const supabase =
  url && key
    ? createClient(
        url,
        key,
        window.Capacitor?.isNativePlatform?.()
          ? { auth: { flowType: 'pkce', detectSessionInUrl: false } }
          : undefined,
      )
    : null
export default supabase
