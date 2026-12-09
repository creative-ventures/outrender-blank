import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const [, , origin, manifestPath] = process.argv
if (!origin || !manifestPath) throw new Error('Usage: node scripts/review-site.mjs <site URL> <review JSON>')
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
const binding = JSON.parse(await readFile('.outrender-project.json', 'utf8'))
const registry = (await readFile('src/app/installed.js', 'utf8')).split('\n', 1)[0]
const prefix = '// Outrender placements '
if (!registry.startsWith(prefix)) throw new Error('The placement registry has an unknown format.')
const placements = JSON.parse(registry.slice(prefix.length))
const devices = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } }
const themes = ['light', 'dark']
const errors = []

function requireCheck(condition, message) {
  if (!condition) errors.push(message)
}

function localePath(path, code, tag) {
  return tag === binding.design.languages.defaultLocale ? path : '/' + code + (path === '/' ? '' : path)
}

async function open(page, url, theme) {
  await page.addInitScript(value => localStorage.setItem('theme', value), theme)
  const response = await page.goto(url, { waitUntil: 'load' })
  if (!response?.ok()) throw new Error('Cannot open ' + url + ' (HTTP ' + response?.status() + ')')
  await page.evaluate(() => document.fonts.ready)
}

function chromeState() {
  const opening = [...document.querySelectorAll('main section, main [data-layout]')].find(element => !element.closest('nav, footer'))
  const nav = document.querySelector('[data-menu-wrap]')
  if (!opening || !nav) return null
  const wrapper = opening.closest('[data-section-background], [data-section-tone]')
  const expected = wrapper?.getAttribute('data-section-background') ??
    (opening.classList.contains('dark') ? 'dark' : wrapper?.getAttribute('data-section-tone') ?? 'original')
  const actual = nav.getAttribute('data-nav-field') ?? 'light'
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  function rgba(color) {
    context.clearRect(0, 0, 1, 1)
    context.fillStyle = '#000'
    context.fillStyle = color
    context.fillRect(0, 0, 1, 1)
    return [...context.getImageData(0, 0, 1, 1).data]
  }
  function background(node, fallback = [255, 255, 255]) {
    const layers = []
    for (let current = node; current; current = current.parentElement) {
      if (current === document.body && node.closest('nav')) break
      const color = rgba(getComputedStyle(current).backgroundColor)
      if (color[3]) layers.push(color)
      if (color[3] === 255) break
    }
    return layers.reverse().reduce((base, [r, g, b, alpha]) => {
      const weight = alpha / 255
      return [r, g, b].map((channel, index) => channel * weight + base[index] * (1 - weight))
    }, fallback)
  }
  function ratio(text, field) {
    const luminance = ([r, g, b]) => [r, g, b].map(value => value / 255)
      .map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
      .reduce((sum, channel, index) => sum + channel * [.2126, .7152, .0722][index], 0)
    const levels = [luminance(text), luminance(field)]
    return (Math.max(...levels) + .05) / (Math.min(...levels) + .05)
  }
  const field = background(opening)
  const imageBacked = expected === 'image' || opening.matches('[data-blend-media="bleed"]') ||
    Boolean(opening.querySelector('[data-section-photo], .editorial-spread__research-backdrop img')) ||
    Boolean(opening.querySelector(':scope > .absolute.inset-0 > :is(img, picture, video)'))
  const transparent = rgba(getComputedStyle(nav.firstElementChild).backgroundColor)[3] === 0
  const controls = [...nav.querySelectorAll('a, button, select')].filter(element => {
    const style = getComputedStyle(element)
    const box = element.getBoundingClientRect()
    return box.width && box.height && style.visibility !== 'hidden' && style.display !== 'none' && style.opacity !== '0'
  })
  const lowContrast = controls.flatMap(element => {
    // Primary button appearance comes from the approved binding; the ordinary
    // chrome still needs to read against the opening surface.
    if (element.matches('.site-bubble, .site-arc.primary')) return []
    if (imageBacked && transparent && rgba(getComputedStyle(element).backgroundColor)[3] === 0) return []
    const label = element.getAttribute('aria-label') || element.innerText.trim()
    const style = getComputedStyle(element)
    const bars = element.querySelectorAll('[data-burger-line]')
    const isIcon = Boolean(bars.length || !label)
    const ink = bars.length ? getComputedStyle(bars[0]).backgroundColor : style.color
    const contrast = ratio(rgba(ink), background(element, field))
    return contrast < (isIcon ? 3 : 4.5) ? [{ label, ratio: contrast.toFixed(2) }] : []
  })
  return { expected, actual, imageBacked, lowContrast, visibleControls: controls.length }
}

async function browserReview(page, path, tag, config, device, theme) {
  const where = path + ' ' + device + ' ' + theme
  await open(page, new URL(path, origin).href, theme)
  const article = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    width: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
    text: [document.title, document.querySelector('meta[name=description]')?.content, document.body.innerText,
      ...[...document.querySelectorAll('[aria-label], img[alt], input[placeholder]')]
        .filter(element => element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden')
        .map(element => element.getAttribute('aria-label') || element.getAttribute('alt') || element.getAttribute('placeholder'))].join('\n'),
  }))
  requireCheck(article.lang.toLowerCase() === tag.toLowerCase(), where + ' should declare ' + tag)
  requireCheck(article.width <= article.viewport, where + ' overflows its viewport')
  requireCheck(config.requiredText?.length, where + ' needs independently reviewed localized UI examples')
  for (const phrase of config.requiredText ?? []) requireCheck(article.text.includes(phrase), where + ' missing localized text: ' + phrase)
  for (const phrase of config.forbiddenText ?? []) requireCheck(!article.text.includes(phrase), where + ' contains untranslated text: ' + phrase)
  if (tag.toLowerCase().split('-')[0] === 'ru') {
    let copy = article.text.replace(/https?:\/\/[^\s]+|[\w.+-]+@[\w.-]+\.[a-z]+/gi, '')
    for (const brand of config.allowedLatin ?? []) copy = copy.replaceAll(brand, '')
    const fragments = [...new Set(copy.match(/[A-Za-z]{2,}(?:[-’'][A-Za-z]+)*/g) ?? [])]
    requireCheck(!fragments.length, where + ' has unreviewed Latin UI text: ' + fragments.join(', '))
  }

  await page.locator('[data-menu-wrap]').first().waitFor({ state: 'visible' })
  // The header determines its field after hydration.
  await page.waitForFunction(() => document.querySelector('[data-menu-wrap]') &&
    [...document.querySelectorAll('main section, main [data-layout]')].some(element => !element.closest('nav, footer')))
  let header = await page.evaluate(chromeState)
  if (header?.actual !== header?.expected) {
    await page.waitForFunction(() => {
      const nav = document.querySelector('[data-menu-wrap]')
      const opening = [...document.querySelectorAll('main section, main [data-layout]')].find(element => !element.closest('nav, footer'))
      if (!nav || !opening) return false
      const field = opening.closest('[data-section-background], [data-section-tone]')
      return (nav.getAttribute('data-nav-field') ?? 'light') === (field?.getAttribute('data-section-background') ??
        (opening.classList.contains('dark') ? 'dark' : field?.getAttribute('data-section-tone') ?? 'original'))
    }, undefined, { timeout: 1000 }).catch(() => undefined)
    header = await page.evaluate(chromeState)
  }
  requireCheck(header?.visibleControls, where + ' has no visible catalogue header controls')
  requireCheck(header?.actual === header?.expected, where + ' header uses ' + header?.actual + ' above ' + header?.expected)
  for (const control of header?.lowContrast ?? []) requireCheck(false, where + ' header contrast: ' + control.label + ' ' + control.ratio + ':1')
  if (header?.imageBacked) requireCheck(config.imageHeaderReviewed?.[device]?.[theme] === true,
    where + ' needs a visual contrast review of the actual image behind the header')
}

async function pixels(page, url, selector, theme, frameSelector) {
  await open(page, url, theme)
  const scope = frameSelector ? page.frameLocator(frameSelector) : page
  const element = scope.locator(selector)
  await element.waitFor({ state: 'visible' })
  await element.evaluate(async root => {
    const images = [...root.querySelectorAll('img')]
    await Promise.all(images.map(image => image.decode().catch(() => undefined)))
  })
  return element.screenshot({ animations: 'disabled', caret: 'hide' })
}

async function compare(page, actual, reference) {
  return page.evaluate(async ([left, right]) => {
    async function decode(data) {
      const image = new Image()
      image.src = 'data:image/png;base64,' + data
      await image.decode()
      const canvas = new OffscreenCanvas(image.width, image.height)
      const context = canvas.getContext('2d')
      context.drawImage(image, 0, 0)
      return context.getImageData(0, 0, image.width, image.height)
    }
    const [a, b] = await Promise.all([decode(left), decode(right)])
    if (a.width !== b.width || a.height !== b.height) return 'different dimensions: ' + a.width + '×' + a.height + ' vs ' + b.width + '×' + b.height
    let changed = 0
    for (let i = 0; i < a.data.length; i += 4) {
      if (a.data[i] !== b.data[i] || a.data[i + 1] !== b.data[i + 1] || a.data[i + 2] !== b.data[i + 2] || a.data[i + 3] !== b.data[i + 3]) changed++
    }
    return changed ? changed + ' pixels differ' : null
  }, [actual.toString('base64'), reference.toString('base64')])
}

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
try {
  const pages = [...new Set(placements.map(row => row.page))]
  requireCheck(pages.length > 0, 'No installed pages to review')
  for (const [device, viewport] of Object.entries(devices)) {
    for (const theme of themes) {
      // New pages prevent theme or app state leaking between independent captures.
      const options = { viewport, colorScheme: theme, reducedMotion: 'reduce', deviceScaleFactor: 1 }
      for (const [code, tag] of Object.entries(binding.localeTags)) {
        for (const source of pages) {
          const path = localePath(source, code, tag)
          const page = await browser.newPage(options)
          try {
            await browserReview(page, path, tag, manifest.pages?.[path] ?? {}, device, theme)
          } catch (error) {
            errors.push(path + ' ' + device + ' ' + theme + ': ' + error.message)
          } finally {
            await page.close()
          }
        }
      }
      for (const row of placements) {
        const label = row.page + '#' + row.instance + ' ' + device + ' ' + theme
        const review = manifest.visual?.[row.page]?.[row.instance]?.[device]?.[theme]
        if (!review?.reference || !review.selector || review.version !== row.version || !review.provenance?.trim()) {
          errors.push(label + ' needs an independent reference for this exact catalogue version')
          continue
        }
        const path = new URL(row.page, origin)
        const reference = new URL(review.reference)
        if (reference.origin === path.origin && reference.pathname === path.pathname) {
          errors.push(label + ' references the page under test')
          continue
        }
        const actualPage = await browser.newPage(options)
        const referencePage = await browser.newPage(options)
        try {
          const actual = await pixels(actualPage, path.href, review.selector, theme)
          const expected = await pixels(referencePage, reference.href, review.referenceSelector ?? review.selector, theme, review.referenceFrame)
          const difference = await compare(actualPage, actual, expected)
          requireCheck(!difference, label + ': ' + difference)
        } catch (error) {
          errors.push(label + ': ' + error.message)
        } finally {
          await Promise.all([actualPage.close(), referencePage.close()])
        }
      }
    }
  }
} finally {
  await browser.close()
}

for (const row of placements) {
  const review = manifest.marketing?.sections?.[row.page]?.[row.instance]
  requireCheck(manifest.marketing?.reviewer?.trim() && review?.purpose?.trim() && review?.approved === true,
    row.page + '#' + row.instance + ' needs an independent marketing approval with a purpose in the page sequence')
}
if (errors.length) {
  console.error(errors.join('\n'))
  process.exitCode = 1
} else {
  console.log('Passed header, localization, and catalogue pixel checks. Independent marketing approvals recorded.')
}
