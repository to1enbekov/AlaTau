import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Trash2 } from 'lucide-react'
import { List, Row } from '../ui/List'
import Sheet from './Sheet'
import { deleteAccount, deletionBlock } from './session'
const next = { sos: ['/app/sos', 'deleteSosFirst'], hike: ['/app/group', 'deleteHikeFirst'] }
function Confirm({ close }) {
  const { t } = useTranslation(),
    [agreed, agree] = useState(false),
    [busy, wait] = useState(false),
    [failed, fail] = useState(false),
    [blocked, block] = useState(null)
  async function run() {
    wait(true)
    fail(false)
    try {
      const reason = (await deletionBlock()) || (await deleteAccount())
      if (reason) block(reason)
    } catch {
      fail(true)
    } finally {
      wait(false)
    }
  }
  if (blocked)
    return (
      <Sheet title={t('deleteAccount')} close={close}>
        <p role="alert">{t(next[blocked][1])}</p>
        <Link className="btn primary" to={next[blocked][0]}>
          {t(blocked === 'sos' ? 'sos' : 'group')}
        </Link>
      </Sheet>
    )
  return (
    <Sheet title={t('deleteAccount')} close={close}>
      <p>{t('deleteGone')}</p>
      <p>{t('deleteStays')}</p>
      <label className="row toggle">
        <input type="checkbox" checked={agreed} onChange={(e) => agree(e.target.checked)} />
        {t('deleteAgree')}
      </label>
      {failed && (
        <p role="alert" className="danger">
          {t('deleteFailed')}
        </p>
      )}
      <button className="btn emergency" disabled={!agreed || busy} onClick={run}>
        {t(busy ? 'deleting' : 'deleteForever')}
      </button>
    </Sheet>
  )
}
export default function DeleteAccount() {
  const { t } = useTranslation(),
    [open, show] = useState(false)
  return (
    <>
      <List>
        <Row icon={Trash2} tone="red" title={t('deleteAccount')} danger onClick={() => show(true)} />
      </List>
      {open && <Confirm close={() => show(false)} />}
    </>
  )
}
