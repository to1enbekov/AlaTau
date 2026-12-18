import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { phrases } from './phrases'
export const languages = ['ru', 'kk', 'en']
const resources = Object.fromEntries(
  languages.map((lang, i) => [
    lang,
    { translation: Object.fromEntries(Object.entries(phrases).map(([k, v]) => [k, v[i]])) },
  ]),
)
i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: localStorage.getItem('lang') || 'ru',
    fallbackLng: 'ru',
    interpolation: { escapeValue: false },
  })
document.documentElement.lang = i18n.language
i18n.on('languageChanged', (lang) => {
  localStorage.setItem('lang', lang)
  document.documentElement.lang = lang
})
export default i18n
