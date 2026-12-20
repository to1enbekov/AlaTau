import lighthouse from 'lighthouse'
import { launch } from 'chrome-launcher'
import { chromium } from '@playwright/test'
import { writeFileSync, mkdirSync } from 'node:fs'
const url = 'http://127.0.0.1:4175/'
const keys = ['performance', 'accessibility', 'best-practices', 'seo']
const lines = [['trial', 'utc', ...keys].join(',')]
mkdirSync('docs/lighthouse/v4', { recursive: true })
for (let n = 1; n <= 5; n++) {
  const chrome = await launch({
    chromePath: chromium.executablePath(),
    chromeFlags: ['--headless=new', '--no-first-run', '--disable-gpu', '--disable-extensions'],
  })
  try {
    const browser = await chromium.connectOverCDP('http://127.0.0.1:' + chrome.port)
    const page = await browser.contexts()[0].newPage()
    await page.goto(url + 'robots.txt')
    await page.evaluate(() => {
      localStorage.lang = 'en'
      localStorage.theme = 'light'
    })
    await page.close()
    const result = await lighthouse(url, {
      port: chrome.port,
      onlyCategories: keys,
      logLevel: 'error',
      disableStorageReset: true,
      formFactor: 'mobile',
      locale: 'en-US',
      output: 'json',
    })
    const { lhr } = result
    if (lhr.runtimeError) throw Error(lhr.runtimeError.message)
    const scores = keys.map((k) => Math.round(lhr.categories[k].score * 100))
    const failed = Object.entries(lhr.audits)
      .filter(([, a]) => a.scoreDisplayMode === 'binary' && a.score === 0)
      .map(([id]) => id)
    const audit = {
      time: lhr.fetchTime,
      url: lhr.finalDisplayedUrl,
      version: lhr.lighthouseVersion,
      agent: lhr.userAgent,
      formFactor: lhr.configSettings.formFactor,
      mode: lhr.configSettings.throttlingMethod,
      scores: Object.fromEntries(keys.map((k, i) => [k, scores[i]])),
      failed,
      timing: Object.fromEntries(
        [
          'first-contentful-paint',
          'largest-contentful-paint',
          'cumulative-layout-shift',
          'speed-index',
          'total-blocking-time',
        ].map((k) => [k, lhr.audits[k].numericValue]),
      ),
    }
    writeFileSync('docs/lighthouse/v4/run-' + n + '.json', JSON.stringify(audit, null, 2))
    lines.push([n, lhr.fetchTime, ...scores].join(','))
    writeFileSync('docs/evidence/lighthouse.csv', lines.join('\n') + '\n')
    console.log(n, scores, failed)
    await browser.close()
  } finally {
    await chrome.kill()
  }
}
