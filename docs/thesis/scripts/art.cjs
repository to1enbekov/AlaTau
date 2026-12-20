const { chromium } = require(process.env.PW_PATH || (() => { try { return require.resolve('@playwright/test') } catch { return 'C:/Users/knt/Desktop/ALA/AlaTau/node_modules/@playwright/test' } })())
const fs = require('fs'), path = require('path')
;(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 2 })
  for (const n of ['furmanov', 'bao', 'talgar', 'kok', 'panorama']) {
    const svg = fs.readFileSync(path.resolve(__dirname, '../../../public/art/' + n + '.svg'), 'utf8')
    await p.setContent(`<html><body style="margin:0">${svg.replace('<svg', '<svg id="s"')}</body></html>`)
    const el = await p.$('#s'); await el.screenshot({ path: path.resolve(__dirname, '../build/art/' + n + '.png') })
  }
  await b.close(); console.log('ok')
})()
