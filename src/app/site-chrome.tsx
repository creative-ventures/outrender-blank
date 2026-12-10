import type { ComponentType } from 'react'
import type { Locale } from '@/locales/registry'
import HeaderCompact from '@/starter-chrome/sites-header-compact/block'
import FooterCompact from '@/starter-chrome/sites-footer-compact/block'
import { componentProps } from './component-props'
import { siteTitle } from './site-settings'
import { SectionAppearance } from './theme'
import { installed } from './installed'
import { imageForeground } from './section-backgrounds'

type Route = { locale: Locale; page: string }

type HeaderPlacement = { id?: string; page: string; instance: string; Block: ComponentType<Record<string, unknown>> }

export function isSiteHeader(id?: string) {
  return id === 'sites-header-compact' || id === 'sites-header-wide'
}

export function StarterHeader({ locale, page }: Route) {
  const placements = (installed as HeaderPlacement[]).filter(row => row.page === page)
  const header = placements.find(row => isSiteHeader(row.id))
  const opening = placements.find(row => !isSiteHeader(row.id) && !row.id?.startsWith('sites-footer-'))
  const openingForeground = imageForeground(opening && componentProps(page, opening.instance, locale)?.imageForeground)
  const Block = header?.Block ?? HeaderCompact
  return <header data-site-header="">
    <Block home="/" name={siteTitle} openingForeground={openingForeground}
      {...componentProps(page, header?.instance ?? 'sites-header-compact', locale)} />
  </header>
}

export function StarterFooter({ locale, page }: Route) {
  if ((installed as HeaderPlacement[]).some(row => row.page === page &&
    (row.id ?? row.instance).startsWith('sites-footer-'))) return null

  return <SectionAppearance>
    <FooterCompact {...componentProps(page, 'sites-footer-compact', locale)} />
  </SectionAppearance>
}
