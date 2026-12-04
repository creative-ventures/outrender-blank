'use client'

/**
 * Cursor-with-marquee effect (Osmo).
 * https://www.osmo.supply/resource/cursor-with-marquee-effect
 *
 * Mount this component once anywhere in the tree. It injects a fixed
 * cursor element that follows the pointer. Any element on the page
 * with `data-cursor-marquee-text="Some text"` will, on hover, trigger
 * the cursor card to reveal and scroll that text as a marquee.
 *
 * Media targets declare a stock fallback with `data-cursor-marquee-media`.
 * They use the design system's image badge setting and the page language.
 * Controls inside a target and draggable rails keep their own affordances.
 */

import { useEffect, useRef } from 'react'
import gsap from 'gsap'

const HOVER_OUT_DELAY = 0.4 // seconds
const FOLLOW_DURATION = 0.4 // seconds
const SPEED_MULTIPLIER = 5 // text.length / speed = marquee duration
/** What a reader operates in place. Nothing else inside a target is let off. */
const CONTROLS =
  'button, input, select, textarea, [role="button"], [role="tab"], [role="slider"], [role="switch"], [role="checkbox"], [role="radio"]'
const MEDIA_TARGET = '[data-cursor-marquee-media]'
const TARGETS = `[data-cursor-marquee-text], ${MEDIA_TARGET}`
const MEDIA_LABELS: Record<string, { view: string; enlarge: string }> = {
  en: { view: 'View', enlarge: 'Enlarge' },
  ru: { view: 'Смотреть', enlarge: 'Увеличить' },
  ar: { view: 'عرض', enlarge: 'تكبير' },
}

export default function CursorMarquee() {
  const cursorRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    // Desktop-only: touch / coarse-pointer devices don't have a real cursor
    // to attach this effect to, and on mobile the capsule briefly flashes
    // on tap which reads as a glitch. Bail out on those.
    if (typeof window !== 'undefined') {
      const hoverable = window.matchMedia('(hover: hover) and (pointer: fine)').matches
      if (!hoverable) return
    }

    const cursor = cursorRef.current
    if (!cursor) return
    const targets = cursor.querySelectorAll<HTMLElement>(
      '[data-cursor-marquee-text-target]',
    )
    if (targets.length === 0) return

    const xTo = gsap.quickTo(cursor, 'x', { duration: FOLLOW_DURATION, ease: 'power3' })
    const yTo = gsap.quickTo(cursor, 'y', { duration: FOLLOW_DURATION, ease: 'power3' })

    let pauseTimeout: ReturnType<typeof setTimeout> | null = null
    let activeEl: Element | null = null
    let pointer: { x: number; y: number } | null = null

    const playFor = (el: Element, text: string) => {
      if (pauseTimeout) clearTimeout(pauseTimeout)
      const theme = el.getAttribute('data-cursor-marquee-theme') || 'dark'
      const sec = text.length / SPEED_MULTIPLIER
      targets.forEach((t) => {
        t.textContent = text
        t.style.animationPlayState = 'running'
        t.style.animationDuration = `${sec}s`
      })
      cursor.setAttribute('data-cursor-marquee-status', 'active')
      cursor.setAttribute('data-cursor-marquee-theme', theme)
      activeEl = el
    }

    const pauseLater = () => {
      cursor.setAttribute('data-cursor-marquee-status', 'not-active')
      if (pauseTimeout) clearTimeout(pauseTimeout)
      pauseTimeout = setTimeout(() => {
        targets.forEach((t) => {
          t.style.animationPlayState = 'paused'
        })
      }, HOVER_OUT_DELAY * 1000)
      activeEl = null
    }

    const checkTarget = () => {
      if (!pointer) return
      const el = document.elementFromPoint(pointer.x, pointer.y)
      let hit = el?.closest(TARGETS) ?? null
      // A control inside a target silences the capsule over itself. The capsule
      // rides on the pointer, so over a button it covers the very thing about to
      // be pressed — the video control's glyph vanished under it. The target's
      // own anchor is not a control inside it, and keeps its capsule. Controls
      // are known by their tag and role, never by an opt-out attribute: that
      // attribute existed, and it ended up on screenshots.
      const control = el ? el.closest(CONTROLS) : null
      if (hit && control && control !== hit && hit.contains(control)) hit = null
      // Draggable rails own their pointer affordance.
      if (el?.closest('[data-catalogue-drag-cursor] [data-gallery-drag]')) hit = null
      let text = hit?.getAttribute('data-cursor-marquee-text')?.trim()
      if (hit?.matches(MEDIA_TARGET)) {
        const style = getComputedStyle(hit)
        if (style.getPropertyValue('--image-badge').trim() === 'none') {
          hit = null
        } else if (!text) {
          const language = document.documentElement.lang.toLowerCase().split('-')[0]
          const labels = Object.hasOwn(MEDIA_LABELS, language) ? MEDIA_LABELS[language] : MEDIA_LABELS.en
          const opensLightbox = hit.getAttribute('data-cursor-marquee-media') === 'enlarge'
            && style.getPropertyValue('--gallery-lightbox').trim() !== '0'
          text = opensLightbox ? labels.enlarge : labels.view
        }
      }
      if (hit !== activeEl || (hit && text !== targets[0].textContent)) {
        if (activeEl) pauseLater()
        if (hit && text) playFor(hit, text)
      }
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        pointer = null
        if (activeEl) pauseLater()
        return
      }
      pointer = { x: e.clientX, y: e.clientY }
      xTo(pointer.x)
      yTo(pointer.y)
      checkTarget()
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('scroll', checkTarget, { passive: true })
    const bindingObserver = new MutationObserver(checkTarget)
    bindingObserver.observe(document.documentElement, { attributeFilter: ['style', 'lang'] })

    const initT = setTimeout(() => {
      if (!activeEl) cursor.setAttribute('data-cursor-marquee-status', 'not-active')
    }, 500)

    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', checkTarget)
      bindingObserver.disconnect()
      if (pauseTimeout) clearTimeout(pauseTimeout)
      clearTimeout(initT)
    }
  }, [])

  return (
    <>
      <div
        ref={cursorRef}
        data-cursor-marquee-status=""
        className="cursor-marquee fixed left-0 top-0 z-[100] pointer-events-none hidden md:flex"
        aria-hidden="true"
      >
        <div className="cursor-marquee__card">
          <span
            data-cursor-marquee-text-target=""
            className="cursor-marquee__text-span"
          >
            &nbsp;
          </span>
          <span
            data-cursor-marquee-text-target=""
            className="cursor-marquee__text-span is--duplicate"
          >
            &nbsp;
          </span>
        </div>
      </div>
    </>
  )
}
