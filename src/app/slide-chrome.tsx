'use client'

import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import project from '../../.outrender-project.json'
import './slide-chrome.css'

const tokens = project.tokens as Record<string, string | number>
const lockup = tokens['--project-lockup']
const url = (project.design as { meta?: { url?: string } }).meta?.url
const domain = url && URL.canParse(url) ? new URL(url).hostname.toUpperCase() : ''

export function SlideChrome({ number }: { number: number }) {
  return <div className="outrender-slide-chrome">
    <div className="outrender-slide-index" dir="ltr">
      <span className="outrender-slide-marker" aria-hidden="true" />
      <span className="outrender-slide-number">{String(number).padStart(2, '0')}</span>
      {domain && <span>{domain}</span>}
    </div>
    {lockup && <span className="outrender-slide-lockup" role="img" aria-label={project.name}
      style={{ '--slide-project-lockup': lockup } as CSSProperties} />}
  </div>
}

export function CatalogueSlideChrome({ number }: { number: number }) {
  const marker = useRef<HTMLTemplateElement>(null)
  const [section, setSection] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => {
    const placement = marker.current?.parentElement
    // Inside the section, the chrome inherits its resolved foreground, including native colour treatments.
    setSection(placement?.querySelector<HTMLElement>(':scope > section, :scope > div > section') ??
      placement ?? null)
  }, [])
  return <><template ref={marker} data-slide-chrome-anchor />{section && createPortal(<SlideChrome number={number} />, section)}</>
}
