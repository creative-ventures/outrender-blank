'use client'

import gsap from 'gsap'
import { useEffect, useRef } from 'react'

const TRACK = '[data-catalogue-drag-cursor] [data-gallery-drag]'
const FOLLOW_DURATION = 0.4

export default function DragCursor() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const cursorRoot = ref.current
    if (!cursorRoot || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const cursor: HTMLDivElement = cursorRoot
    const xTo = gsap.quickTo(cursor, 'x', { duration: FOLLOW_DURATION, ease: 'power3.out' })
    const yTo = gsap.quickTo(cursor, 'y', { duration: FOLLOW_DURATION, ease: 'power3.out' })
    let track: HTMLElement | null = null
    let pressed = false

    function hide() {
      track?.removeAttribute('data-drag-cursor')
      track = null
      pressed = false
      delete cursor.dataset.visible
      delete cursor.dataset.pressed
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== 'mouse') return hide()
      if (pressed) {
        xTo(event.clientX)
        yTo(event.clientY)
        return
      }
      const target = document.elementFromPoint(event.clientX, event.clientY)
      const next = target?.closest<HTMLElement>(TRACK)
      if (!next || target?.closest('[data-slideshow="thumb"]')) return hide()
      if (next !== track) {
        hide()
        track = next
        track.setAttribute('data-drag-cursor', '')
        xTo(event.clientX, event.clientX)
        yTo(event.clientY, event.clientY)
        cursor.dataset.visible = ''
      } else {
        xTo(event.clientX)
        yTo(event.clientY)
      }
    }

    function press(event: PointerEvent) {
      if (event.button !== 0 || event.pointerType !== 'mouse' || !track) return
      pressed = true
      cursor.dataset.pressed = ''
    }

    function release(event: PointerEvent) {
      if (!pressed) return
      pressed = false
      delete cursor.dataset.pressed
      move(event)
    }

    function leave(event: PointerEvent) {
      if (!event.relatedTarget) hide()
    }

    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', press)
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', hide)
    document.addEventListener('pointerout', leave)
    window.addEventListener('blur', hide)
    window.addEventListener('scroll', hide, { passive: true })
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', press)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', hide)
      document.removeEventListener('pointerout', leave)
      window.removeEventListener('blur', hide)
      window.removeEventListener('scroll', hide)
      hide()
      gsap.killTweensOf(cursor)
    }
  }, [])

  return (
    <div ref={ref} className="catalogue-drag-cursor" aria-hidden="true">
      <span className="catalogue-drag-cursor__dot" />
      <span className="catalogue-drag-cursor__bubble">Drag</span>
      <span className="catalogue-drag-cursor__dot" />
    </div>
  )
}
