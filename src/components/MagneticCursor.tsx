'use client'

import gsap from 'gsap'
import { Flip } from 'gsap/Flip'
import { useEffect, useRef } from 'react'

import { clsx as cn } from 'clsx'

if (typeof window !== 'undefined') {
  gsap.registerPlugin(Flip)
}

export default function MagneticCursor() {
  const cursorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const cursorRoot = cursorRef.current
    if (!cursorRoot) return
    if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return
    // Stable refs for nested handlers (strict null checks)
    const cursorEl: HTMLDivElement = cursorRoot

    const cursorBg = cursorEl.querySelector<HTMLElement>('.cursor-bg')
    if (!cursorBg) return
    const magneticBgEl: HTMLElement = cursorBg

    gsap.set(cursorEl, { xPercent: -50, yPercent: -50 })

    const xTo = gsap.quickTo(cursorEl, 'x', { duration: 0.6, ease: 'power3' })
    const yTo = gsap.quickTo(cursorEl, 'y', { duration: 0.6, ease: 'power3' })

    const onMove = (e: MouseEvent) => {
      xTo(e.clientX)
      yTo(e.clientY)
    }
    window.addEventListener('mousemove', onMove)

    const enterMap = new Map<HTMLElement, () => void>()
    const leaveMap = new Map<HTMLElement, () => void>()

    function bind(target: HTMLElement) {
      if (enterMap.has(target)) return
      const bgHolder = target.querySelector<HTMLElement>('[data-magnetic-cursor-bg]')
      if (!bgHolder) return

      const onEnter = () => {
        const state = Flip.getState(magneticBgEl)
        bgHolder.appendChild(magneticBgEl)
        Flip.from(state, { ease: 'back.out(1)', duration: 0.3 })
      }
      const onLeave = () => {
        const state = Flip.getState(magneticBgEl, { props: 'opacity' })
        cursorEl.appendChild(magneticBgEl)
        Flip.from(state, { ease: 'power4.out', duration: 0.5 })
      }

      enterMap.set(target, onEnter)
      leaveMap.set(target, onLeave)
      target.addEventListener('mouseenter', onEnter)
      target.addEventListener('mouseleave', onLeave)
    }

    function unbind(target: HTMLElement) {
      const onEnter = enterMap.get(target)
      const onLeave = leaveMap.get(target)
      if (onEnter) target.removeEventListener('mouseenter', onEnter)
      if (onLeave) target.removeEventListener('mouseleave', onLeave)
      enterMap.delete(target)
      leaveMap.delete(target)
    }

    function scanAll() {
      enterMap.forEach((_, target) => {
        if (!target.isConnected) unbind(target)
      })
      document.querySelectorAll<HTMLElement>('[data-magnetic-cursor-target]').forEach(bind)
    }

    scanAll()

    const observer = new MutationObserver(() => scanAll())
    observer.observe(document.body, { childList: true, subtree: true })

    return () => {
      observer.disconnect()
      window.removeEventListener('mousemove', onMove)
      enterMap.forEach((_, target) => unbind(target))
      if (magneticBgEl.parentElement !== cursorEl) cursorEl.appendChild(magneticBgEl)
    }
  }, [])

  return (
    <div
      className="pointer-events-none fixed left-0 top-0 z-[9999] aspect-square w-3 rounded-[100em] [@media(hover:none)]:hidden [@media(pointer:coarse)]:hidden"
      ref={cursorRef}
    >
      <div className={cn('cursor-bg', 'h-full w-full rounded-[inherit] bg-current opacity-0')} />
    </div>
  )
}
