import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Sheet from './Sheet'
import WatchCard from './WatchCard'
import { createLink, removeLink, watchURL } from './watch'
import { localStatus } from './watchStatus'
import { attempt, notify, uid, useTrail } from './state'
export default function WatchSheet({ g, close }) {
  const { t } = useTranslation(),
    s = useTrail(),
    [busy, wait] = useState(false)
  const run = (action) =>
    attempt(async () => {
      wait(true)
      try {
        await action(g.id)
      } finally {
        wait(false)
      }
    })
  async function send() {
    const url = watchURL(s.watch)
    if (navigator.share) return navigator.share({ url }).catch((e) => e.name !== 'AbortError' && copy(url))
    return copy(url)
  }
  async function copy(url) {
    await navigator.clipboard.writeText(url)
    notify(t('copied'))
  }
  if (s.demo)
    return (
      <Sheet title={t('watchLink')} close={close}>
        <p>{t('watchDemo')}</p>
        <WatchCard data={localStatus(s, g, uid(), s.demoTime)} time={s.demoTime} />
      </Sheet>
    )
  return (
    <Sheet title={t('watchLink')} close={close}>
      <p>{t('watchAbout')}</p>
      <p>{t('watchShows')}</p>
      {s.watch ? (
        <>
          <input
            readOnly
            aria-label={t('watchLink')}
            value={watchURL(s.watch)}
            onClick={(e) => e.target.select()}
          />
          <button className="btn primary" onClick={() => attempt(send)}>
            {t(navigator.share ? 'share' : 'copy')}
          </button>
          <button className="btn danger" disabled={busy} onClick={() => run(removeLink)}>
            {t('watchOff')}
          </button>
        </>
      ) : (
        <button className="btn primary" disabled={busy} onClick={() => run(createLink)}>
          {t('watchCreate')}
        </button>
      )}
    </Sheet>
  )
}
