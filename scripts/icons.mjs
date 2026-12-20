import sharp from 'sharp'
import fs from 'node:fs'
const mark =
  '<svg viewBox="0 0 512 512" width="1024" height="1024" xmlns="http://www.w3.org/2000/svg"><rect width="512" height="512" fill="#123c30"/><circle cx="330" cy="162" r="36" fill="#62ed87"/><path d="M88 355 225 125 371 355 310 355 226 217 190 280 220 263 273 355Z" fill="white"/><path d="M314 261 345 216 427 355 373 355Z" fill="#62ed87"/></svg>'
const svg = Buffer.from(mark)
for (const n of [180, 192, 512, 1024])
  await sharp(svg)
    .resize(n, n)
    .png()
    .toFile('public/icon-' + n + '.png')
const links = []
for (const [w, h, d] of [
  [320, 568, 2],
  [375, 667, 2],
  [360, 780, 3],
  [414, 736, 3],
  [414, 896, 3],
  [428, 926, 3],
  [390, 844, 2],
  [390, 844, 3],
  [393, 852, 3],
  [430, 932, 3],
  [414, 896, 2],
  [375, 812, 3],
  [402, 874, 3],
  [440, 956, 3],
]) {
  const f = 'splash-' + w + 'x' + h + '-' + d + '.png'
  await sharp({ create: { width: w * d, height: h * d, channels: 3, background: '#123c30' } })
    .composite([
      {
        input: await sharp(svg)
          .resize(120 * d)
          .png()
          .toBuffer(),
      },
    ])
    .png()
    .toFile('public/' + f)
  links.push(
    '<link rel="apple-touch-startup-image" href="/' +
      f +
      '" media="(device-width: ' +
      w +
      'px) and (device-height: ' +
      h +
      'px) and (-webkit-device-pixel-ratio: ' +
      d +
      ')">',
  )
}
const html = fs
  .readFileSync('index.html', 'utf8')
  .replace(/<link rel="apple-touch-startup-image".+?>\s*/g, '')
fs.writeFileSync('index.html', html.replace('</head>', links.join('\n') + '\n</head>'))
