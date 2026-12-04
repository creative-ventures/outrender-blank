import { notFound } from 'next/navigation'
import type { ComponentType } from 'react'
import type { Locale } from '@/locales/registry'
import project from '../../.outrender-project.json'
import { installed } from './installed'
import { componentProps } from './component-props'
import { CatalogueSlideChrome } from './slide-chrome'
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
  if (!blocks.length && page !== '/') notFound()
  return <>{blocks.map(({ instance, tone, background, Block }, index) =>
    <SectionAppearance key={instance} tone={tone} background={background}>
      <Block {...componentProps(page, instance, locale)} locale={locale} />
      {project.product === 'slides' && <CatalogueSlideChrome number={index + 1} />}
    </SectionAppearance>
  )}</>
}
