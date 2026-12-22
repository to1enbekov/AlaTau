import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowDownToLine } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { promptInstall } from '../install'
import { appOrigin } from '../trail/links'
import { measure } from '../trail/format'
// The APK is built by the release workflow, so the link names a published release, not this build.
const release = 'v1.5.0'
const apk = 'https://github.com/to1enbekov/AlaTau/releases/download/' + release + '/AlaTau.apk'
function Android() {
  const { t } = useTranslation(),
    [tip, show] = useState(false)
  return (
    <>
      <p>{t(tip ? 'installAndroid' : 'installChoice')}</p>
      <a className="btn primary" href={apk}>
        <ArrowDownToLine size={20} />
        {t('apk')} · {release} · ≈ {measure(7, 'MB')}
      </a>
      <button className="btn" onClick={async () => show(!(await promptInstall()))}>
        {t('installPwa')}
      </button>
    </>
  )
}
export default function Install() {
  const { t } = useTranslation(),
    [platform, choose] = useState(/Android/.test(navigator.userAgent) ? 'Android' : 'iOS')
  return (
    <section id="install" className="installBlock">
      <div className="stack">
        <h2>{t('installApp')}</h2>
        <div className="platforms">
          {['iOS', 'Android'].map((p) => (
            <button key={p} aria-pressed={p === platform} onClick={() => choose(p)}>
              {p}
            </button>
          ))}
        </div>
        {platform === 'iOS' ? (
          <ol className="iosSteps">
            {['iosOpen', 'iosShare', 'iosHome'].map((key, i) => (
              <li key={key}>
                <span>{i + 1}</span>
                {t(key)}
              </li>
            ))}
          </ol>
        ) : (
          <Android />
        )}
      </div>
      <QRCodeSVG
        value={platform === 'Android' ? apk : appOrigin + '/'}
        size={168}
        marginSize={3}
        title={platform === 'Android' ? t('apk') : t('iosOpen')}
        className="qr"
      />
    </section>
  )
}
