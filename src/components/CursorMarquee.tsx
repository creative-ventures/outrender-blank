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
 * There is no off switch, and that is deliberate. Every card, row, link and
 * picture on a page carries the capsule — screenshots included, where it has
 * been argued that it "covers the interface": the capsule is a pill at the
 * pointer, the frame under it still lifts, and a site where the pictures fall
 * silent while the cards talk reads as half-built. An attribute that switched
 * it off, `data-cursor-marquee-off`, was meant for the play button on a clip
 * and was put on screenshot frames instead; it is gone, and `npm run audit`
 * fails on it.
 *
 * What does silence it is a real control inside a target, recognised by what
 * it is rather than by a flag: a button or a form field, where a pill at the
 * pointer would sit on the very glyph about to be pressed.
 */

import { useEffect, useRef } from 'react'
import gsap from 'gsap'

const HOVER_OUT_DELAY = 0.4 // seconds
const FOLLOW_DURATION = 0.4 // seconds
const SPEED_MULTIPLIER = 5 // text.length / speed = marquee duration
/** What a reader operates in place. Nothing else inside a target is let off. */
const CONTROLS =
  'button, input, select, textarea, [role="button"], [role="tab"], [role="slider"], [role="switch"], [role="checkbox"], [role="radio"]'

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
    let lastX = 0
    let lastY = 0

    const playFor = (el: Element) => {
      if (pauseTimeout) clearTimeout(pauseTimeout)
      const text = el.getAttribute('data-cursor-marquee-text') || ''
      const theme = el.getAttribute('data-cursor-marquee-theme') || 'dark'
      const sec = (text.length || 1) / SPEED_MULTIPLIER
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
      const el = document.elementFromPoint(lastX, lastY)
      let hit = el ? el.closest('[data-cursor-marquee-text]') : null
      // A control inside a target silences the capsule over itself. The capsule
      // rides on the pointer, so over a button it covers the very thing about to
      // be pressed — the video control's glyph vanished under it. The target's
      // own anchor is not a control inside it, and keeps its capsule. Controls
      // are known by their tag and role, never by an opt-out attribute: that
      // attribute existed, and it ended up on screenshots.
      const control = el ? el.closest(CONTROLS) : null
      if (hit && control && control !== hit && hit.contains(control)) hit = null
      if (hit !== activeEl) {
        if (activeEl) pauseLater()
        if (hit) playFor(hit)
      }
    }

    const onMove = (e: PointerEvent) => {
      lastX = e.clientX
      lastY = e.clientY
      xTo(lastX)
      yTo(lastY)
      checkTarget()
    }

    const onScroll = () => {
      xTo(lastX)
      yTo(lastY)
      checkTarget()
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })

    const initT = setTimeout(() => {
      cursor.setAttribute('data-cursor-marquee-status', 'not-active')
    }, 500)

    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', onScroll)
      if (pauseTimeout) clearTimeout(pauseTimeout)
      clearTimeout(initT)
    }
  }, [])

  return (
    <>
      {/* Scoped styles — injected once with the component */}
      <style jsx global>{`
        .cursor-marquee {
          z-index: 100;
          pointer-events: none;
          justify-content: center;
          align-items: center;
          display: flex;
          position: fixed;
          top: 0;
          left: 0;
          transform: translate(-50%, -50%);
        }
        .cursor-marquee__card {
          color: #fff;
          background-color: rgb(32, 29, 29);
          justify-content: center;
          align-items: center;
          display: flex;
          position: absolute;
          overflow: hidden;
          transition: all 0.4s cubic-bezier(0.75, 0, 0.25, 1);
          transform: translateY(0%) rotate(0.001deg);
          clip-path: inset(calc(50% - 0.25em) round 50em);
          will-change: clip-path;
          opacity: 0;
        }
        /* Show only while hovering a marquee target. Remains invisible otherwise. */
        [data-cursor-marquee-status='active'] .cursor-marquee__card {
          clip-path: inset(0 round 50em);
          transform: translateY(-25%) rotate(0.001deg);
          opacity: 1;
        }
        /* Theme variants — dark (default): charcoal bg / white text, light: white bg / dark text. */
        [data-cursor-marquee-theme='light'] .cursor-marquee__card {
          background-color: #fff;
          color: rgb(32, 29, 29);
        }
        [data-cursor-marquee-theme='dark'] .cursor-marquee__card {
          background-color: rgb(32, 29, 29);
          color: #fff;
        }
        @keyframes translateXCursor {
          to {
            transform: translateX(-100%);
          }
        }
        .cursor-marquee__text-span {
          white-space: nowrap;
          transform-origin: 0;
          padding: 0.5em 0.25em;
          font-size: 1.125em;
          font-weight: 500;
          letter-spacing: -0.01em;
          line-height: 1;
          display: block;
          position: relative;
          animation: translateXCursor 10s linear infinite paused;
          transition: opacity 0.15s ease-in-out 0.25s;
          opacity: 0;
        }
        [data-cursor-marquee-status='active'] .cursor-marquee__text-span {
          transition: opacity 0.15s ease-in-out 0s;
          opacity: 1;
        }
        .cursor-marquee__text-span.is--duplicate {
          position: absolute;
          left: 100%;
        }
      `}</style>

      {/*
        `fixed left-0 top-0 z-[100] pointer-events-none` are Tailwind utilities
        (shipped in the external CSS bundle, present at first paint). They MUST
        be here, not only in the styled-jsx `.cursor-marquee` rule below: in dev
        styled-jsx isn't inlined into the SSR <head>, so its `position: fixed`
        lands a frame late. Without these utilities this overlay (the first child
        of the page) renders in-flow for that frame and shoves the first section
        — and the whole page — down ~24px, then snaps up on hydration. The values
        duplicate the styled-jsx rule exactly, so there's no conflict.
      */}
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
