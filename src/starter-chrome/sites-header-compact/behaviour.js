const media =
  '.plate, .frame, .small-slot, .inline-slot, .media-placeholder, .split-field, img:not(.scheme-image), video'

export function bindGridMedia(section) {
  const frames = section.querySelectorAll(media)
  frames.forEach((frame) => frame.setAttribute('data-grid-media', ''))
  let activeFrame
  let bounds
  function move(event) {
    let frame = event.target.closest('[data-grid-media]')
    // Keep the original hit area as the visible frame shrinks under the pointer.
    if (!frame && activeFrame && event.pageX >= bounds.left && event.pageX < bounds.right &&
        event.pageY >= bounds.top && event.pageY < bounds.bottom) frame = activeFrame
    if (!frame || event.pointerType === 'touch') return hide()
    if (frame !== activeFrame) {
      activeFrame?.removeAttribute('data-media-hovered')
      const rect = frame.getBoundingClientRect()
      bounds = { left: rect.left + scrollX, right: rect.right + scrollX,
        top: rect.top + scrollY, bottom: rect.bottom + scrollY }
      activeFrame = frame
      frame.setAttribute('data-media-hovered', '')
    }
  }
  function hide() {
    activeFrame?.removeAttribute('data-media-hovered')
    activeFrame = null
  }
  section.addEventListener('pointermove', move)
  section.addEventListener('pointerleave', hide)
  return () => {
    hide()
    section.removeEventListener('pointermove', move)
    section.removeEventListener('pointerleave', hide)
  }
}

export function bindCounters(section) {
  const counters = new Map()
  for (const el of section.querySelectorAll('.metric, .tile strong, [data-count]')) {
    const node = Array.from(el.childNodes).find((n) => n.nodeType === Node.TEXT_NODE && /\d/.test(n.data))
    if (!node) continue
    counters.set(el, { node, animation: null })
  }
  if (!counters.size) return () => {}
  function restore(counter) {
    if (!counter.animation) return
    counter.animation.replaceWith(counter.node)
    counter.animation = null
  }
  function roll(counter) {
    restore(counter)
    const value = counter.node.data
    const number = document.createElement('span')
    number.className = 'grid-odometer'
    number.setAttribute('role', 'img')
    number.setAttribute('aria-label', value)
    let remaining = value.replace(/\D/g, '').length
    for (const character of value) {
      if (!/\d/.test(character)) {
        number.append(document.createTextNode(character))
        continue
      }
      const mask = document.createElement('span')
      mask.className = 'grid-digit'
      const reel = document.createElement('span')
      const stop = Number(character) || 10
      reel.textContent = Array.from({ length: stop + 1 }, (_, i) => i % 10).join('\n')
      reel.style.setProperty('--digit-stop', -stop + 'em')
      reel.style.animationDelay = --remaining * 50 + 'ms'
      mask.append(reel)
      number.append(mask)
    }
    counter.node.replaceWith(number)
    counter.animation = number
    // Return the final, selectable text once the last (leftmost) reel settles.
    const last = number.querySelector('.grid-digit > span')
    last.addEventListener('animationend', () => {
      if (counter.animation === number) restore(counter)
    }, { once: true })
  }
  return observeMotion(section, counters, roll, restore, style => style.getPropertyValue('--animate-numbers').trim() !== '0')
}

export function bindHeadings(section) {
  const headings = new Map()
  const selector = 'h1,h2,h3,h4,h5,h6,.title,.sub.block,.big.block,.hero.block,.rowtitle'
  for (const el of section.querySelectorAll(selector)) {
    if (!el.parentElement.closest(selector) && !el.closest('.metric,[data-count]'))
      headings.set(el, { el, runs: [], timer: null })
  }
  function restore(heading) {
    clearTimeout(heading.timer)
    for (const [run, text] of heading.runs) run.replaceWith(text)
    heading.runs.length = 0
  }
  function reveal(heading) {
    restore(heading)
    const walker = document.createTreeWalker(heading.el, NodeFilter.SHOW_TEXT)
    const nodes = []
    while (walker.nextNode()) {
      if (!walker.currentNode.parentElement.closest('svg,.metric,[data-count],.grid-odometer'))
        nodes.push(walker.currentNode)
    }
    const step = Math.min(9, 800 / Math.max(1, heading.el.textContent.length))
    let index = 0
    for (const text of nodes) {
      const run = document.createElement('span')
      for (const char of text.data) {
        if (!char.trim()) { run.append(char); continue }
        const letter = document.createElement('span')
        letter.className = 'grid-heading-character'
        letter.style.setProperty('--letter-delay', index++ * step + 'ms')
        letter.textContent = char
        run.append(letter)
      }
      text.replaceWith(run)
      heading.runs.push([run, text])
    }
    heading.timer = setTimeout(() => restore(heading), 400 + index * step)
  }
  return observeMotion(section, headings, reveal, restore, style => style.getPropertyValue('--animate-headings').trim() !== '0')
}

function observeMotion(section, targets, play, restore, enabledByDesign) {
  if (!targets.size) return () => {}
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const target = targets.get(entry.target)
      if (entry.isIntersecting) play(target)
      else restore(target)
    }
  })
  let previous
  function sync() {
    const enabled = !reduced.matches && enabledByDesign(getComputedStyle(section))
    if (previous === enabled) return
    previous = enabled
    observer.disconnect()
    for (const [el, target] of targets) {
      restore(target)
      if (enabled) observer.observe(el)
    }
  }
  const settings = new MutationObserver(sync)
  for (let el = section.parentElement; el; el = el.parentElement)
    settings.observe(el, { attributes: true, attributeFilter: ['style', 'class'] })
  reduced.addEventListener('change', sync)
  sync()
  return () => {
    observer.disconnect()
    settings.disconnect()
    reduced.removeEventListener('change', sync)
    targets.forEach(restore)
  }
}

// Expand only the vertical intervals occupied by shallow absolute-positioned images.
// Text and captions below those intervals follow their original grid coordinates.
export function sizeSitePlates(section) {
  const blocks = Array.from(section.querySelectorAll(':scope > .block')).filter((el) => el.style.top.endsWith('%'))
  const plates = blocks.filter((el) => el.matches('.plate') && el.style.height.endsWith('%'))
  if (section.dataset.format !== 'sites' || !plates.length) return
  const desktop = matchMedia('(min-width: 1024px)').matches
  const base = (section.clientWidth * 9) / 16
  const ranges = []
  for (const el of plates) {
    const start = parseFloat(el.style.top) / 100
    const span = parseFloat(el.style.height) / 100
    const stretch = (el.clientWidth * 9) / 16 / (base * span)
    if (desktop && stretch > 1) ranges.push({ start, end: start + span, stretch })
  }
  const stops = [...new Set([0, 1, ...ranges.flatMap((r) => [r.start, r.end])])].sort((a, b) => a - b)
  function position(y) {
    let height = y * base
    for (let i = 1; i < stops.length && y > stops[i - 1]; i++) {
      const left = stops[i - 1],
        right = stops[i]
      const rate = Math.max(1, ...ranges.filter((r) => r.start <= left && r.end >= right).map((r) => r.stretch))
      height += (Math.min(y, right) - left) * base * (rate - 1)
    }
    return height
  }
  section.style.height = ranges.length ? position(1) + 'px' : ''
  for (const el of blocks) {
    const y = parseFloat(el.style.top) / 100
    el.style.setProperty('--site-top', ranges.length ? position(y) + 'px' : '')
    if (el.style.height.endsWith('%'))
      el.style.setProperty(
        '--site-height',
        ranges.length ? position(y + parseFloat(el.style.height) / 100) - position(y) + 'px' : ''
      )
    el.toggleAttribute('data-expanded', !!ranges.length)
  }
}
