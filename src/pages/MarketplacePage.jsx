import { useTranslation } from 'react-i18next'
import { marketText, localizeRow } from '../marketText'
import { useEffect, useState } from 'react'
import Guide from '../components/marketplace/GuideCard'
import Equipment from '../components/marketplace/EquipmentCard'
import Transfer from '../components/marketplace/TransferCard'
import Housing from '../components/marketplace/HousingCard'
import Detail from '../components/marketplace/MarketplaceDetailModal'
import { getGuides, getEquipment, getTransfers, getHousing, recordMarketLead } from '../services/marketplace'
import { guides } from '../data/guides'
import { equipment } from '../data/equipment'
import { transfers } from '../data/transfers'
import { housing } from '../data/housing'
import { supabase } from '../lib/supabase'
import NavBar from '../ui/NavBar'
import { useAuth } from '../context/AuthContext'
function getCatalog() {
  return {
    get guides() {
      return [marketText('Гиды'), Guide, 'guide', getGuides, guides]
    },
    get equipment() {
      return [marketText('Снаряжение'), Equipment, 'item', getEquipment, equipment]
    },
    get transfers() {
      return [marketText('Трансферы'), Transfer, 'transfer', getTransfers, transfers]
    },
    get housing() {
      return [marketText('Жильё'), Housing, 'housing', getHousing, housing]
    },
  }
}
export default function MarketplacePage() {
  const catalog = getCatalog()
  const { t } = useTranslation()
  const { user } = useAuth()
  const [category, choose] = useState('guides'),
    [item, select] = useState(),
    [rows, set] = useState({}),
    [lead, mark] = useState(false)
  const [, Card, prop, load, examples] = catalog[category]
  useEffect(() => {
    if (supabase)
      load()
        .then((items) => set((old) => ({ ...old, [category]: items.map(localizeRow) })))
        .catch(console.error)
  }, [load, category])
  return (
    <main className="page stack">
      <NavBar title={marketText('Услуги')} back="/app/routes" />
      <div className="rail">
        {Object.entries(catalog).map(([k, [label]]) => (
          <button
            key={k}
            className={'btn chip ' + (k === category ? 'primary' : '')}
            aria-pressed={k === category}
            onClick={() => choose(k)}
          >
            {label}
          </button>
        ))}
      </div>
      <small>{t('catalogNote')}</small>
      {(rows[category] || examples).map((row) => (
        <Card key={row.id} {...{ [prop]: row }} onClick={() => select(row)} />
      ))}
      {item && <Detail item={item} category={category} onClose={() => select(null)} />}
      {user && (
        <button
          className="btn"
          disabled={lead}
          onClick={async () => {
            await recordMarketLead(user.id)
            mark(true)
          }}
        >
          {lead ? marketText('Интерес отмечен') : marketText('Сообщить о запуске')}
        </button>
      )}
    </main>
  )
}
