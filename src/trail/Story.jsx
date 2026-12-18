import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Camera, Download, Share2 } from 'lucide-react'
import { dateOnly, measure } from './format'
import { thumbnail } from './photos'
import { download, share } from './sharing'
import { attempt } from './state'
import { statistics } from './recorder'

async function render(points, photo, title, subtitle) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1920
  const c = canvas.getContext('2d'),
    style = getComputedStyle(document.documentElement)
  const color = (k) => style.getPropertyValue('--' + k).trim()
  c.fillStyle = color('pine')
  c.fillRect(0, 0, 1080, 1920)
  if (photo) {
    const image = new Image()
    image.src = photo
    await image.decode()
    const ratio = Math.max(1080 / image.width, 1040 / image.height),
      w = image.width * ratio,
      h = image.height * ratio
    c.save()
    c.beginPath()
    c.rect(0, 0, 1080, 1040)
    c.clip()
    c.drawImage(image, (1080 - w) / 2, (1040 - h) / 2, w, h)
    c.restore()
  }
  const xs = points.map((p) => p.lon),
    ys = points.map((p) => p.lat)
  const x = Math.min(...xs),
    y = Math.max(...ys),
    dx = Math.max(...xs) - x,
    dy = y - Math.min(...ys)
  const scale = Math.min(850 / (dx * 0.73 || 0.000001), 730 / (dy || 0.000001))
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.beginPath()
  points.forEach((p) =>
    c.lineTo(540 + (p.lon - x - dx / 2) * scale * 0.73, 530 + (y - p.lat - dy / 2) * scale),
  )
  c.lineWidth = 28
  c.strokeStyle = color('ink')
  c.stroke()
  c.lineWidth = 15
  c.strokeStyle = color('color-primary')
  c.stroke()
  c.fillStyle = color('snow')
  c.font = 'bold 58px system-ui'
  c.fillText('AlaTau  /  ' + dateOnly(points[0].at), 70, 1190, 940)
  c.font = 'bold 84px system-ui'
  c.fillText(title, 70, 1370, 940)
  c.font = '600 56px system-ui'
  c.fillText(subtitle, 70, 1510, 940)
  c.fillStyle = color('color-primary')
  c.fillRect(70, 1650, 220, 14)
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9))
  return new File([blob], 'AlaTau-story.jpg', { type: 'image/jpeg' })
}
export default function Story({ points, photo, onPhoto, onReset }) {
  const { t } = useTranslation(),
    [file, save] = useState(),
    [url, preview] = useState()
  const stats = statistics(points),
    elapsed = Math.max(0, Math.round((points.at(-1).at - points[0].at) / 60000))
  const title = t('fromGPS'),
    subtitle =
      measure(stats.meters / 1000, 'km', 2) +
      ' · ↑ ' +
      measure(Math.round(stats.climb)) +
      ' · ' +
      (elapsed ? measure(elapsed, 'min') : measure(Math.round((points.at(-1).at - points[0].at) / 1000), 's'))
  useEffect(() => {
    let alive = true,
      uri
    render(points, photo, title, subtitle).then((f) => {
      if (alive) {
        uri = URL.createObjectURL(f)
        preview(uri)
        save(f)
      }
    })
    return () => {
      alive = false
      if (uri) URL.revokeObjectURL(uri)
    }
  }, [points, photo, title, subtitle])
  return (
    <section className="stack">
      <h2>{t('story')}</h2>
      <p>{subtitle}</p>
      {url && <img src={url} alt={t('story')} className="storyImage" />}
      <label className="btn">
        <Camera size={18} />
        {t('photo')}
        <input
          type="file"
          className="sr-only"
          accept="image/*"
          onChange={(e) => attempt(async () => onPhoto(await thumbnail(e.target.files[0])))}
        />
      </label>
      <small>{t('recordLocal')}</small>
      <button className="btn primary" disabled={!file} onClick={() => share(file)}>
        <Share2 size={18} />
        {t('share')}
      </button>
      <button className="btn" disabled={!file} onClick={() => download(file)}>
        <Download size={18} />
        {t('saveStory')}
      </button>
      <button className="btn" onClick={onReset}>
        {t('againTrack')}
      </button>
    </section>
  )
}
