import { DEFAULT_LOCALE, isLocale } from '@/locales/registry'

export type Route = { params: Promise<{ locale?: string[] }> }

export async function routeFor(params: Route['params']) {
  const { locale: segments = [] } = await params
  const first = segments[0]
  const hasLocale = first !== undefined && isLocale(first)
  return { locale: hasLocale ? first : DEFAULT_LOCALE, page: '/' + (hasLocale ? segments.slice(1) : segments).join('/') }
}
