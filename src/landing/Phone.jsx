import { useTranslation } from 'react-i18next'
// Real screenshots of the demo, made by scripts/previews.mjs in each language.
export default function Phone({ name, alt }) {
  const { i18n } = useTranslation(),
    folder = i18n.language === 'ru' ? '' : i18n.language + '/'
  return (
    <div className="phoneFrame">
      <img src={'/preview/' + folder + name + '.webp'} alt={alt} loading="lazy" width="390" height="844" />
    </div>
  )
}
