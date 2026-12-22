import { useTranslation } from 'react-i18next'
import { ArrowUp, BatteryMedium, Check, UserMinus, UsersRound } from 'lucide-react'
import { Stepper } from './Widgets'
import { Avatar } from './Markers'
import { distance } from './geo'
import { ago, lengthLabel } from './format'
import { useTrail, set, uid, attempt, remote, unwrap } from './state'
import { updateGroup, removeMember, warnings, activeGroup } from './groups'
import { submit } from './dispatch'
export function Members({ g, leader }) {
  const { t } = useTranslation(),
    s = useTrail(),
    issues = warnings(s)
  async function toggle() {
    set({ sharing: !s.sharing })
    if (s.sharing) {
      set({ positions: s.positions.filter((p) => p.user_id !== uid()) })
      if (remote())
        await unwrap(remote().from('live_locations').delete().eq('group_id', g.id).eq('user_id', uid()))
    }
  }
  return (
    <section className="panel stack">
      <h2 className="row">
        <UsersRound />
        {t('members')} · {s.members.length}
      </h2>
      {s.members.map((m, i) => {
        const p = s.positions.find((x) => x.user_id === m.user_id),
          issue = issues.find((x) => x.user_id === m.user_id),
          lead = s.positions.find((x) => x.user_id === g.leader),
          alarm = s.sos.some((x) => x.user_id === m.user_id && !x.cancelled_at)
        return (
          <div className="member" data-position={p ? 'known' : 'waiting'} key={m.user_id}>
            <Avatar index={i + 1} name={m.name} status={alarm ? 'alarm' : issue ? 'lag' : 'ok'} />
            <div className="grow">
              <div className="row spread">
                <b>{m.name}</b>
                <span className={'statTag ' + (alarm || issue ? 'warn' : '')}>
                  {alarm
                    ? 'SOS'
                    : issue
                      ? t(issue.why === 'split' ? 'tooFar' : issue.why) + ' ' + lengthLabel(issue.meters)
                      : m.user_id === g.leader
                        ? t('lead')
                        : p && lead
                          ? t('together')
                          : t('noGPS')}
                </span>
              </div>
              {p && (
                <small className="row">
                  {t('linkFresh')} {ago(p.updated_at, s.demo ? s.demoTime : undefined)}{' '}
                  {p.battery != null && (
                    <>
                      <BatteryMedium size={18} />
                      {p.battery}%
                    </>
                  )}
                  {p.heading != null && (
                    <ArrowUp size={15} style={{ transform: 'rotate(' + p.heading + 'deg)' }} />
                  )}
                </small>
              )}
              {lead && p && m.user_id !== g.leader && (
                <small>
                  {t('leaderDistance')} · {lengthLabel(distance(lead, p))}
                </small>
              )}
            </div>
            {leader && remote() && m.user_id !== uid() && (
              <button
                className="icon plainIcon"
                aria-label={t('removeMember') + ' · ' + m.name}
                onClick={() => {
                  if (confirm(t('removeMember') + ' · ' + m.name + '?'))
                    attempt(() => removeMember(g.id, m.user_id))
                }}
              >
                <UserMinus size={20} />
              </button>
            )}
          </div>
        )
      })}
      {!s.demo && (
        <>
          <label className="row spread toggle">
            {t('shareGPS')}
            <input
              type="checkbox"
              checked={!!s.sharing}
              disabled={!activeGroup(g)}
              onChange={() => attempt(toggle)}
            />
          </label>
          <small>{t('activeGPS')}</small>
        </>
      )}
      {leader && (
        <Stepper
          key={g.id}
          title={t('threshold')}
          initial={g.threshold}
          onChange={(threshold) => attempt(() => updateGroup('groups', { threshold }))}
        />
      )}
    </section>
  )
}
export function Checkpoints({ g }) {
  const { t } = useTranslation(),
    s = useTrail()
  return (
    <section className="panel stack">
      <h2>{t('checks')}</h2>
      <div className="checkRail">
        {[...s.points]
          .sort((a, b) => Number(a.title === 'Финиш') - Number(b.title === 'Финиш'))
          .map((p, i) => {
            const title = s.demo
              ? t(p.title)
              : p.title === 'Финиш'
                ? t('finishPin')
                : p.title === '½'
                  ? t('middlePin')
                  : p.title
            const list = s.checks.filter((c) => c.checkpoint_id === p.id)
            return (
              <div key={p.id}>
                <button
                  className={'btn w-full ' + (list.length ? 'passed' : '')}
                  disabled={!activeGroup(g) || list.some((c) => c.user_id === uid())}
                  onClick={() =>
                    attempt(() =>
                      submit('checkins', { group_id: g.id, id: crypto.randomUUID(), checkpoint_id: p.id }),
                    )
                  }
                >
                  <span className="row spread w-full">
                    <span>
                      {t('pointNumber', { n: i + 1 })} · {title}
                    </span>
                    {list.some((c) => c.user_id === uid()) && <Check size={17} />}
                  </span>
                  <span>{t('progressOf', { done: list.length, total: s.members.length })}</span>
                  <progress aria-label={title} value={list.length} max={s.members.length || 1} />
                </button>
                <small>
                  {list.map((c) => s.members.find((m) => m.user_id === c.user_id)?.name).join(', ')}
                </small>
              </div>
            )
          })}
      </div>
    </section>
  )
}
