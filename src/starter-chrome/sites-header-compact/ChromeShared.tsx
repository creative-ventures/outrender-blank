import { LOCALE_CODES, DEFAULT_LOCALE } from '@/locales/registry'
import { useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import brand from './default-logos.json'
import copy from './chrome-copy.json'
export function languageName(code: string) {
  const name = new Intl.DisplayNames([code], { type: 'language' }).of(code) ?? code
  return name.replace(/^\p{L}/u, letter => letter.toLocaleUpperCase(code))
}
export function cn(...classes: unknown[]) { return classes.filter(Boolean).join(' ') }
export function BrandLogo({className = ''}) {
  return <span role="img" aria-label="Logo" className={cn('sc-lockup',className)} style={{maskImage: 'var(--project-lockup, url("'+brand.lockup+'"))'}}>
    <img alt="" src={brand.lockup} />
  </span>
}
export function useChromeLanguage(locales: string[], fallback: string) {
  const pathname = usePathname() || '/'
  const router = useRouter()
  const segments = pathname.split('/')
  const prefixed = locales.includes(segments[1])
  const [previewLocale,setPreviewLocale] = useState<string>()
  const locale = previewLocale ?? (prefixed ? segments[1] : fallback)
  const lh = (href: string) => prefixed && href.startsWith('/') ? '/' + locale + (href === '/' ? '' : href) : href
  function handleLanguageChange(next: string) {
    if (!locales.includes(next) || next === locale) return
    if (document.querySelector('.component-preview')) {
      setPreviewLocale(next)
      return
    }
    document.cookie = 'preferredLanguage=' + encodeURIComponent(next) + '; max-age=31536000; path=/; samesite=lax'
    if (prefixed) segments.splice(1,1)
    router.push((next === fallback ? '' : '/' + next) + (segments.join('/') || '/') + location.search + location.hash)
  }
  const language = locale.split('-')[0] as keyof typeof copy
  const t = copy[language] ?? copy.en
  return { t, locale, lh, pathname, handleLanguageChange }
}
export function GuideLines() {
  return <div aria-hidden="true" className="sc-guides">
    {Array.from({ length: 8 }, (_, index) => <span key={index} />)}
  </div>
}

export function SectionAxis() {
  return <div aria-hidden="true" className="sc-axis" />
}

export const defaultLanguages = {locales:LOCALE_CODES,defaultLocale:DEFAULT_LOCALE as string}
type ChromeLink = { label: string; href: string; mobileLabel?: string; note?: string }
export type ChromeOptions = {
  openingForeground?: 'light' | 'dark'
  dropdown?: boolean; wordmark?: boolean; languages?: typeof defaultLanguages
  links?: ChromeLink[]; columns?: {eyebrow:string; tinted?:boolean; links:ChromeLink[]}[]
  home?: string; name?: string; registered?: boolean; email?: string; primary?: ChromeLink; secondary?: ChromeLink
}
