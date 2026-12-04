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
 * Media targets use `data-cursor-marquee-media` and supply the image's alt text.
 * They follow the design system's image badge setting.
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
    const card = cursor.querySelector<HTMLElement>('.cursor-marquee__card')
    const track = cursor.querySelector<HTMLElement>('.cursor-marquee__track')
    const [primary, duplicate] = cursor.querySelectorAll<HTMLElement>('[data-cursor-marquee-text-target]')
    if (!card || !track || !primary || !duplicate) return

    const xTo = gsap.quickTo(cursor, 'x', { duration: FOLLOW_DURATION, ease: 'power3' })
    const yTo = gsap.quickTo(cursor, 'y', { duration: FOLLOW_DURATION, ease: 'power3' })

    let pauseTimeout: ReturnType<typeof setTimeout> | null = null
    let activeEl: Element | null = null
    let activeText = ''
    let pointer: { x: number; y: number } | null = null

    const playFor = (el: Element, text: string) => {
      if (pauseTimeout) clearTimeout(pauseTimeout)
      const theme = el.getAttribute('data-cursor-marquee-theme') || 'dark'
      const media = el.matches(MEDIA_TARGET)
      cursor.toggleAttribute('data-cursor-marquee-wide', media)
      let trackText = text
      if (media) {
        primary.textContent = text
        const textWidth = primary.getBoundingClientRect().width
        card.style.setProperty('--cursor-marquee-width', `${textWidth}px`)
        const minWidth = parseFloat(getComputedStyle(card).minWidth)
        const repeat = Math.ceil(minWidth / Math.max(1, textWidth))
        if (repeat > 1) trackText = Array<string>(repeat).fill(text).join('\u2002') + '\u2002'
      }
      const sec = trackText.length / SPEED_MULTIPLIER
      primary.textContent = trackText
      duplicate.textContent = trackText
      track.style.animationDuration = `${sec}s`
      track.style.animationPlayState = 'running'
      for (const animation of track.getAnimations()) animation.currentTime = 0
      cursor.setAttribute('data-cursor-marquee-status', 'active')
      cursor.setAttribute('data-cursor-marquee-theme', theme)
      activeEl = el
      activeText = text
    }

    const pauseLater = () => {
      cursor.setAttribute('data-cursor-marquee-status', 'not-active')
      if (pauseTimeout) clearTimeout(pauseTimeout)
      pauseTimeout = setTimeout(() => {
        track.style.animationPlayState = 'paused'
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
      if (hit?.matches(MEDIA_TARGET) && getComputedStyle(hit).getPropertyValue('--image-badge').trim() === 'none') hit = null
      const text = hit?.getAttribute('data-cursor-marquee-text')?.trim()
      if (hit !== activeEl || (hit && text !== activeText)) {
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
    bindingObserver.observe(document.documentElement, { attributeFilter: ['style'] })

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
          <div className="cursor-marquee__track">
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
      </div>
    </>
  )
}
