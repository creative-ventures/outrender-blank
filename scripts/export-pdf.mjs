import { chromium } from 'playwright-core'

const [, , source, output = 'slides.pdf'] = process.argv
if (!source || !/^https?:\/\//.test(source)) {
  throw new Error('Usage: npm run pdf -- http://localhost:3000/en [slides.pdf]')
}
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
  const response = await page.goto(source, { waitUntil: 'load' })
  if (!response?.ok() || !await page.locator('main[data-product=slides] > *').count()) {
    throw new Error('Open a rendered slide deck with at least one installed slide.')
  }
  await page.waitForFunction(() => [...document.querySelectorAll('main[data-product=slides] > *')].every(slide =>
    !slide.querySelector('[data-slide-chrome-anchor]') || slide.querySelector('.outrender-slide-chrome')))
  await page.evaluate(async () => {
    for (const image of document.images) image.loading = 'eager'
    await document.fonts.ready
    await Promise.all(Array.from(document.images, image => image.decode().catch(() => undefined)))
  })
  await page.pdf({ path: output, preferCSSPageSize: true, printBackground: true })
  console.log(output)
} finally {
  await browser.close()
}
