import { chromium, devices } from '@playwright/test'
import { gzipSync } from 'node:zlib'
import { readFile } from 'node:fs/promises'
import { basename } from 'node:path'
const browser = await chromium.launch()
try {
  for (const path of ['/', '/app']) {
    const page = await browser.newPage({
      ...devices['Pixel 8'],
      serviceWorkers: 'block',
      reducedMotion: 'reduce',
    })
    const requested = new Set()
    await page.addInitScript(() =>
      Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }),
    )
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url())
      if (url.hostname !== '127.0.0.1') return route.abort()
      if (url.pathname.endsWith('.js')) requested.add(basename(url.pathname))
      return route.continue()
    })
    await page.goto('http://127.0.0.1:4175' + path)
    await page.locator(path === '/' ? '.hero' : '.mapFoot').waitFor()
    await page.waitForLoadState('networkidle')
    const entries = await Promise.all(
      [...requested]
        .sort()
        .map(async (file) => [file, gzipSync(await readFile('dist/assets/' + file)).length]),
    )
    const bytes = entries.reduce((total, [, n]) => total + n, 0)
    console.log(path, bytes, 'bytes gzip', entries)
    if (bytes >= 200000) process.exitCode = 1
    await page.close()
  }
} finally {
  await browser.close()
}
