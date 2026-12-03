'use client'

import { useEffect, useRef } from 'react'

export default function ViewportVideo({ webm, mp4, poster, label }: {
  webm: string
  mp4: string
  poster?: string
  label: string
}) {
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const element = video.current
    if (!element || !window.IntersectionObserver) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    const sync = () => {
      if (visible && !motion.matches) void element.play().catch(() => undefined)
      else element.pause()
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    }, { threshold: 0.15 })
    observer.observe(element)
    motion.addEventListener('change', sync)
    return () => {
      observer.disconnect()
      motion.removeEventListener('change', sync)
      element.pause()
    }
  }, [])

  return <video ref={video} aria-label={label} muted playsInline loop preload="none" poster={poster}>
    <source src={webm} type="video/webm" />
    <source src={mp4} type="video/mp4" />
  </video>
}
