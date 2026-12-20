import { useEffect, useState } from 'react'
import { supabase as db } from '../lib/supabase'
import { AuthContext } from './AuthContext.js'
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(!!db)
  useEffect(() => {
    if (!db || sessionStorage.getItem('demo') === '1') return
    let active = true,
      generation = 0
    async function load(session) {
      const id = ++generation
      const row = session
        ? (await db.from('users').select('*').eq('id', session.user.id).maybeSingle()).data
        : null
      if (active && generation === id) {
        setUser(row || (session ? { id: session.user.id } : null))
        setLoading(false)
      }
    }
    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((_, s) => {
      setTimeout(() => {
        if (active) load(s)
      }, 0)
    })
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])
  return <AuthContext.Provider value={{ user, setUser, loading }}>{children}</AuthContext.Provider>
}
