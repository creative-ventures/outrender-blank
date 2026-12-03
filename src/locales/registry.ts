import binding from '../../.outrender-project.json'

export type Locale = string
const tags: Record<string, string> = binding.localeTags
export const LOCALE_CODES = Object.keys(tags)
export const DEFAULT_LOCALE = LOCALE_CODES.find(code => tags[code] === binding.design.languages.defaultLocale)!
export const PREFIXED_LOCALES = LOCALE_CODES.filter(code => code !== DEFAULT_LOCALE)
export const LOCALES = Object.fromEntries(LOCALE_CODES.map(code => {
  const htmlLang = tags[code]
  const locale = new Intl.Locale(htmlLang)
  const script = locale.maximize().script
  const dir = ['Arab', 'Hebr', 'Thaa', 'Nkoo', 'Adlm', 'Rohg', 'Syrc', 'Samr', 'Mand'].includes(script || '') ? 'rtl' : 'ltr'
  const label = new Intl.DisplayNames([htmlLang], {type: 'language'}).of(htmlLang) || htmlLang
  return [code, {code, label, short: code.toUpperCase(), htmlLang, dir, script, ogLocale: htmlLang.replaceAll('-', '_')}]
}))

export function isLocale(value: string): value is Locale {
  return (LOCALE_CODES as string[]).includes(value)
}

/** Reads the locale out of a pathname. Unknown or absent prefix → default. */
export function getLocaleFromPath(pathname: string): Locale {
  const segment = pathname.split('/')[1] ?? ''
  return isLocale(segment) ? segment : DEFAULT_LOCALE
}

/** Drops the locale prefix: `/ru/resources` → `/resources`, `/ru` → `/`. */
export function stripLocale(pathname: string): string {
  const segment = pathname.split('/')[1] ?? ''
  if (!isLocale(segment) || segment === DEFAULT_LOCALE) return pathname || '/'
  return pathname.slice(segment.length + 1) || '/'
}

/** Rewrites an app-relative href into the given locale. */
export function localizeHref(href: string, locale: Locale): string {
  if (!href.startsWith('/')) return href
  const bare = stripLocale(href)
  if (locale === DEFAULT_LOCALE) return bare
  return bare === '/' ? `/${locale}` : `/${locale}${bare}`
}
