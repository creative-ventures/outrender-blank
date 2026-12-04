import type { CSSProperties, ReactNode } from 'react'
import project from '../../.outrender-project.json'
import { sectionBackgrounds, type SectionBackground } from './section-backgrounds'
import { SlideChrome } from './slide-chrome'
import './section-background.css'

export function SlideFrame({ number, background = 'white', image, className, children }: {
  number: number
  background?: SectionBackground
  image?: string
  className?: string
  children: ReactNode
}) {
  if (!sectionBackgrounds.includes(background)) {
    throw new Error(`Unknown slide background "${background}". Choose ${sectionBackgrounds.join(', ')}.`)
  }
  const style = {
    ...project.tokens,
    ...(background === 'image' && image ? { '--section-image': `url(${JSON.stringify(image)})` } : {}),
  } as CSSProperties
  return <div data-slide-frame="" data-section-background={background} className={className} style={style}>
    {children}
    <SlideChrome number={number} />
  </div>
}
