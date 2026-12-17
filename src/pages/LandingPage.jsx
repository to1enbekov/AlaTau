import {Link} from 'react-router-dom'
import {useTranslation} from 'react-i18next'
import Controls from '../Controls'
import {promptInstall} from '../install'
export default function LandingPage(){
 const {t}=useTranslation()
 return <main className="page stack"><header className="row spread"><b>AlaTau</b><Controls/></header><h1>{t('title')}</h1><p>{t('intro')}</p><Link className="btn primary" to="/app">{t('open')}</Link><button className="btn" onClick={async()=>{if(!await promptInstall())document.querySelector('details').open=true}}>{t('install')}</button><details><summary>iOS / Android</summary>Safari → Поделиться → На экран «Домой». Chrome → ⋮ → Установить.</details></main>
}
