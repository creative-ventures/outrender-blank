import { notFound } from 'next/navigation'
import type { ComponentType } from 'react'
import type { Locale } from '@/locales/registry'
import StarterIntro from '@/starter-sections/sites-quiet-opener/block'
import project from '../../.outrender-project.json'
import { installed } from './installed'
import { componentProps } from './component-props'
import { CatalogueSlideChrome } from './slide-chrome'
import { SlideFrame } from './slide-frame'
import { SectionAppearance, type SectionBackground } from './theme'

type Placement = {
  background?: SectionBackground
  tone?: 'original' | 'light' | 'dark'
  page: string
  instance: string
  Block: ComponentType<{ locale: Locale }>
}

export default function Content({ locale, page }: { locale: Locale; page: string }) {
  const blocks = (installed as Placement[]).filter(block => block.page === page)
  if (!blocks.length) {
    if (page !== '/') notFound()
    if (project.product !== 'sites') return null
    return <div data-starter-intro>
      <SectionAppearance>
        <StarterIntro locale={locale} />
      </SectionAppearance>
    </div>
  }
  const slides = project.product === 'slides'
  return <>{blocks.map(({ instance, tone, background, Block }, index) => {
    const body = <Block {...componentProps(page, instance, locale)} locale={locale} />
    if (slides && background) {
      return <SlideFrame key={instance} number={index + 1} background={background}>{body}</SlideFrame>
    }
    return <SectionAppearance key={instance} tone={tone} background={background}>
      {body}
      {slides && <CatalogueSlideChrome number={index + 1} />}
    </SectionAppearance>
  })}</>
}
