import { readFileSync } from 'node:fs'
import sharp from 'sharp'
const dem = readFileSync('public/relief.bin')
const v = (x, z) =>
  dem.readUInt16LE(2 * (Math.max(0, Math.min(139, x)) + 140 * Math.max(0, Math.min(126, z))))
// Orthographic rendering of the DEM, from the north. Foreground slopes occlude more distant rows.
let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1100" viewBox="0 0 1600 1100">'
const project = (x, z) =>
  [800 - (x - 70) * 9.5 + (z - 63) * 2.15, 705 - (z - 63) * 4.15 - (x - 70) * 0.95 - (v(x, z) - 1700) * 0.177]
    .map(Math.round)
    .join(',')
const color = (x, z) => {
  const h = v(x, z),
    a = (v(x + 1, z) - v(x - 1, z)) / 115,
    b = (v(x, z + 1) - v(x, z - 1)) / 115
  const shade = (0.9 * a - 0.4 * b + 0.55) / Math.hypot(1, a, b)
  const snow = Math.min(1, Math.max(0, (h - 2730 - 150 * Math.abs(a)) / 480))
  return (
    'rgb(' +
    [38, 93, 82]
      .map((n, i) =>
        Math.round(
          Math.min(255, (n + shade * 62) * (1 - snow) + ([184, 212, 211][i] + shade * 60) * snow + z * 0.13),
        ),
      )
      .join(',') +
    ')'
  )
}
for (let z = 125; z >= 0; z--) {
  svg +=
    '<path fill="#0d3029" d="M' +
    project(139, z + 1) +
    ' L' +
    project(139, z) +
    ' L' +
    project(139, z).split(',')[0] +
    ',' +
    Math.round(1015 - z * 4.15 - 65) +
    ' L' +
    project(139, z + 1).split(',')[0] +
    ',' +
    Math.round(1015 - (z + 1) * 4.15 - 65) +
    'Z"/>'
  for (let x = 138; x >= 0; x--) {
    const c = color(x, z)
    svg +=
      '<polygon fill="' +
      c +
      '" stroke="' +
      c +
      '" stroke-width="1" points="' +
      [project(x, z), project(x + 1, z), project(x + 1, z + 1), project(x, z + 1)].join(' ') +
      '"/>'
  }
}
for (let x = 138; x >= 0; x--) {
  const base = (n) => project(n, 0).split(',')[0] + ',' + Math.round(1015 - (n - 70) * 0.95)
  svg +=
    '<polygon fill="#10382e" stroke="#10382e" points="' +
    [project(x, 0), project(x + 1, 0), base(x + 1), base(x)].join(' ') +
    '"/>'
}
svg += '</svg>'
await sharp(Buffer.from(svg)).resize(1280).webp({ quality: 90 }).toFile('public/ridge.webp')
const label = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><text x="54" y="275" fill="#123c30" font-size="116" font-family="Arial" font-weight="bold">AlaTau</text><text x="62" y="347" fill="#123c30" font-family="Arial" font-size="34">В горы вместе</text></svg>',
)
await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#e1f2ea' } })
  .composite([
    { input: await sharp('public/ridge.webp').resize(760).png().toBuffer(), left: 434, top: 35 },
    { input: label },
  ])
  .png()
  .toFile('public/og.png')
