import { getLocaleFromPath, stripLocale } from '@/locales/registry'

export type Route = { params: Promise<{ locale?: string[] }> }

export async function routeFor(params: Route['params']) {
  const { locale: segments = [] } = await params
  const pathname = '/' + segments.join('/')
  return { locale: getLocaleFromPath(pathname), page: stripLocale(pathname) }
}
