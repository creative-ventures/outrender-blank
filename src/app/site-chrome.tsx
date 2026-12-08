import type { Locale } from '@/locales/registry'
import HeaderCompact from '@/starter-chrome/sites-header-compact/block'
import FooterCompact from '@/starter-chrome/sites-footer-compact/block'
import { componentProps } from './component-props'
import { siteTitle } from './site-settings'
import { SectionAppearance } from './theme'

type Route = { locale: Locale; page: string }

export function StarterHeader({ locale, page }: Route) {
  return <header>
    <HeaderCompact home="/" name={siteTitle} {...componentProps(page, 'sites-header-compact', locale)} />
  </header>
}

export function StarterFooter({ locale, page }: Route) {
  return <SectionAppearance>
    <FooterCompact {...componentProps(page, 'sites-footer-compact', locale)} />
  </SectionAppearance>
}
