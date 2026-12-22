import { useTranslation } from 'react-i18next'
import { marketText, localizeRow } from '../marketText'
import { useState, useEffect } from 'react'
import NavBar from '../ui/NavBar'
import ChallengeCard from '../components/challenges/ChallengeCard'
import AchievementCard from '../components/profile/AchievementCard'
import { useAuth } from '../context/AuthContext'
import { getChallenges } from '../services/challenges'
import { getUserAchievements } from '../services/user'
const stored = () => {
  try {
    return JSON.parse(localStorage.getItem('practice')) || []
  } catch {
    return []
  }
}
export default function ChallengesPage() {
  const { t } = useTranslation(),
    { user } = useAuth(),
    [rows, set] = useState(null),
    [awards, setAwards] = useState([]),
    [marks, mark] = useState(stored)
  const id = user?.id
  useEffect(() => {
    let live = true
    getChallenges(id)
      .then((list) => {
        if (live) set(list.map(localizeRow))
      })
      .catch(() => {
        if (live) set([])
      })
    if (id)
      getUserAchievements(id)
        .then((list) => {
          if (live) setAwards(list.map(localizeRow))
        })
        .catch(() => {})
    return () => {
      live = false
    }
  }, [id])
  // Self-reported marks stay on the phone: only the server may award real points.
  function toggle(key) {
    const next = marks.includes(key) ? marks.filter((x) => x !== key) : [...marks, key]
    localStorage.setItem('practice', JSON.stringify(next))
    mark(next)
  }
  const isDone = (c) => c.completed || marks.includes(String(c.id))
  const sum = (list) => list.reduce((total, c) => total + c.points, 0)
  const points = sum((rows || []).filter(isDone)),
    max = sum(rows || [])
  return (
    <main className="page stack">
      <NavBar title={t('achieve')} />
      <section className="panel stack">
        <div className="row spread">
          <h2>{rows ? points + ' / ' + max : '…'}</h2>
          <small>{marketText('очков получено')}</small>
        </div>
        <progress className="bar" value={points} max={max || 1} aria-label={marketText('очков получено')} />
        <small>{t('practiceNote')}</small>
      </section>
      {!rows ? (
        <p role="status" className="empty">
          {t('feedLoading')}
        </p>
      ) : (
        rows.map((c) => (
          <ChallengeCard key={c.id} challenge={c} marked={isDone(c)} onToggle={() => toggle(String(c.id))} />
        ))
      )}
      {awards.length > 0 && <h2>{marketText('Достижения')}</h2>}
      {awards.map((a) => (
        <AchievementCard key={a.id} achievement={a} />
      ))}
    </main>
  )
}
