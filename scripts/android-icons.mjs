import sharp from 'sharp'
import { readdirSync } from 'node:fs'
const res = 'android/app/src/main/res/'
for (const folder of readdirSync(res)) {
  for (const file of readdirSync(res + folder).filter((n) => n.endsWith('.png'))) {
    const path = res + folder + '/' + file
    const { width, height } = await sharp(path).metadata()
    if (file === 'splash.png') {
      const mark = await sharp('public/icon-1024.png')
        .resize(Math.floor(Math.min(width, height) * 0.4))
        .png()
        .toBuffer()
      await sharp({ create: { width, height, channels: 3, background: '#123c30' } })
        .composite([{ input: mark }])
        .png()
        .toFile(path)
    } else await sharp('public/icon-1024.png').resize(width, height).png().toFile(path)
  }
}
