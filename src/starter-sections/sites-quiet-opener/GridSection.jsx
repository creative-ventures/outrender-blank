'use client'

import { useEffect, useRef } from 'react'
import { bindCounters, bindHeadings, bindGridMedia, sizeSitePlates } from './behaviour'
import './grid.css'

export default function GridSection({ layout, title, children, product = 'sites', motion = true }) {
  const ref = useRef(null)
  useEffect(() => {
    const section = ref.current
    const motionCleanup = motion ? [
      bindGridMedia(section),
      bindHeadings(section),
      bindCounters(section),
    ] : []
    const axes = section.querySelector('.cell-axes')
    const cells = section.querySelectorAll('.band-cell:not(:has(> h2)), .index > div, .table tr, .block.rule')
    function draw() {
      sizeSitePlates(section)
      const frame = section.getBoundingClientRect()
      if (!frame.width || !frame.height) return
      const rail = section.querySelector('.ruling').getBoundingClientRect()
      const singleColumn = getComputedStyle(section).getPropertyValue('--full-width-axes').trim() === '1'
      const rows = new Map()
      for (const cell of cells) {
        const rect = cell.getBoundingClientRect()
        const edges = singleColumn ? rail : rect
        const left = Math.round(((edges.left - frame.left) * 100000) / frame.width)
        const right = Math.round(((edges.right - frame.left) * 100000) / frame.width)
        for (const edge of [rect.top, rect.bottom]) {
          const y = Math.round(((edge - frame.top) * 100000) / frame.height)
          if (!rows.has(y)) rows.set(y, [])
          rows.get(y).push([left, right])
        }
      }
      const fragment = document.createDocumentFragment()
      function mark(className, x, y, width) {
        const el = document.createElement('span')
        el.className = className
        el.style.left = x / 1000 + '%'
        el.style.top = y / 1000 + '%'
        if (width !== undefined) el.style.width = width / 1000 + '%'
        fragment.append(el)
      }
      for (const [y, edges] of rows) {
        edges.sort((a, b) => a[0] - b[0])
        let [left, right] = edges[0]
        for (const [start, end] of edges.slice(1)) {
          if (start > right) {
            mark('cell-line', left, y, right - left)
            left = start
          }
          right = Math.max(right, end)
        }
        mark('cell-line', left, y, right - left)
        for (const x of new Set(edges.flat())) mark('cell-cross', x, y)
      }
      axes.replaceChildren(fragment)
    }
    let appearance
    if (section.querySelector('.scheme-image')) {
      const pixel = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
      function colourDiagram() {
        pixel.fillStyle = getComputedStyle(section).color
        pixel.fillRect(0, 0, 1, 1)
        const [r, g, b] = pixel.getImageData(0, 0, 1, 1).data
        section.style.setProperty('--scheme-invert', 0.213 * r + 0.715 * g + 0.072 * b > 150 ? '1' : '0')
      }
      colourDiagram()
      appearance = new MutationObserver(colourDiagram)
      for (let parent = section.parentElement; parent; parent = parent.parentElement) {
        appearance.observe(parent, { attributes: true })
      }
    }
    const observer = new ResizeObserver(draw)
    observer.observe(section)
    cells.forEach((cell) => observer.observe(cell))
    return () => {
      motionCleanup.forEach(cleanup => cleanup())
      observer.disconnect()
      appearance?.disconnect()
    }
  }, [motion])
  return (
    <section ref={ref} className="out-grid slide" data-layout={layout} data-format={product} aria-label={title}>
      {children}

      <div className="ruling" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} />
        ))}
      </div>
      <div className="cell-axes" aria-hidden="true" />
    </section>
  )
}
