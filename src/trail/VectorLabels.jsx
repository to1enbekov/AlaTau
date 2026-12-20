import { useEffect, useRef } from 'react'
export default function VectorLabels({ features, projection, width, height, pins }) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    const c = el.getContext('2d')
    const styles = getComputedStyle(el)
    const color = (k) => styles.getPropertyValue('--' + k).trim()
    const project = (point) => {
      const [x, y] = projection(point)
      return [(width * x) / 1000, (height * y) / 900]
    }
    c.setTransform(2, 0, 0, 2, 0, 0)
    c.clearRect(0, 0, width, height)
    c.lineJoin = 'round'
    for (const [layer, points, name] of features) {
      if (name) continue
      c.beginPath()
      for (const p of points) c.lineTo(...project(p))
      c.lineWidth = layer === 'waterway' ? 1.5 : 2
      c.strokeStyle = layer === 'waterway' ? color('color-info') : color('road')
      c.stroke()
    }
    const seen = new Set(),
      boxes = pins.flatMap((p) => {
        const [x, y] = project([p.lon, p.lat])
        return [
          [x, y, 48],
          [x, y - 20, 48],
        ]
      })
    c.font = '600 12px system-ui'
    c.textAlign = 'center'
    for (const [, p, name] of features) {
      if (!name || seen.has(name)) continue
      const [x, y] = project(p),
        half = c.measureText(name).width / 2 + 5
      if (
        x < half ||
        x + half > width ||
        y < 44 ||
        y > height - 30 ||
        boxes.some(([a, b, w]) => Math.abs(x - a) < half + w && Math.abs(y - b) < 20)
      )
        continue
      seen.add(name)
      boxes.push([x, y, half])
      c.lineWidth = 3
      c.strokeStyle = color('color-card')
      c.fillStyle = color('color-text')
      c.strokeText(name, x, y)
      c.fillText(name, x, y)
    }
  }, [features, projection, width, height, pins])
  return (
    <canvas ref={ref} aria-hidden="true" className="vectorLabels" width={2 * width} height={2 * height} />
  )
}
