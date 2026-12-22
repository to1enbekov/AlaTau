import { useTranslation } from 'react-i18next'
const repo = 'https://github.com/to1enbekov/AlaTau'
export function Faq() {
  const { t } = useTranslation()
  return (
    <section id="faq" className="faq">
      <h2>{t('faq')}</h2>
      <div className="list disclosures">
        {[1, 2, 3, 4].map((i) => (
          <details key={i}>
            <summary>{t('faqQ' + i)}</summary>
            <p>{t('faqA' + i)}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
export default function About() {
  const { t } = useTranslation()
  return (
    <footer id="about" className="about">
      <h2>{t('about')}</h2>
      <p className="thesisTitle">{t('thesisTitle')}</p>
      <p>{t('diploma')}</p>
      <p className="danger">{t('emergency')}</p>
      <div className="aboutLinks">
        <a href={repo}>GitHub</a>
        <a href={repo + '/releases'}>{t('releases')}</a>
        <a href={repo + '/blob/main/docs/RISK_MODEL.md'}>{t('risk')}</a>
      </div>
      <small>© OpenStreetMap contributors · Mapzen / AWS Terrain Tiles · Open-Meteo</small>
    </footer>
  )
}
