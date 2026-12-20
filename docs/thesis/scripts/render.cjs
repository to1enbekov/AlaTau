// Render an HTML file to PNG (and optional PDF) with Playwright.
// Usage: node render.cjs in.html out.png [out.pdf] [scale] [version]
const path = require('path')
const fs = require('fs')
const pwPath = process.env.PW_PATH || (() => { try { return require.resolve('@playwright/test') } catch { return 'C:/Users/knt/Desktop/ALA/AlaTau/node_modules/@playwright/test' } })()
const { chromium } = require(pwPath)
;(async () => {
  const [, , input, png, pdf, scale = '2', version = ''] = process.argv
  let html = fs.readFileSync(input, 'utf8').replaceAll('{{version}}', version)
  const tmp = path.join(path.dirname(input), '.render.html')
  fs.writeFileSync(tmp, html)
  const browser = await chromium.launch()
  const page = await browser.newPage({ deviceScaleFactor: Number(scale) })
  await page.goto(require('node:url').pathToFileURL(path.resolve(tmp)).href)
  const size = await page.evaluate(() => ({ w: document.body.scrollWidth, h: document.body.scrollHeight }))
  await page.setViewportSize({ width: size.w, height: size.h })
  await page.screenshot({ path: png, fullPage: false })
  if (pdf && pdf !== '-') await page.pdf({ path: pdf, width: size.w + 'px', height: size.h + 'px', printBackground: true, pageRanges: '1' })
  await browser.close()
  fs.unlinkSync(tmp)
  console.log('rendered', png, size)
})()
