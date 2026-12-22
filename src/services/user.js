import { supabase } from '../lib/supabase'

export async function getUserAchievements(userId) {
  const { data, error } = await supabase
    .from('user_achievements')
    .select('unlocked_at, achievements(*)')
    .eq('user_id', userId)

  if (error) throw error
  return (data || []).map((ua) => ({
    id: ua.achievements.id,
    title: ua.achievements.title,
    description: ua.achievements.description,
    icon: ua.achievements.icon,
    unlockedAt: ua.unlocked_at,
  }))
}

export async function updateProfile(userId, fields) {
  const { data, error } = await supabase.from('users').update(fields).eq('id', userId).select().single()
  if (error) throw error
  return data
}
