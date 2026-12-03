import binding from '../../.outrender-project.json'
import titles from '../../scripts/og-titles.json'
import { DEFAULT_LOCALE, LOCALE_CODES, localizeHref, isLocale } from '@/locales/registry'

import { listArticles } from './blog'

type Publishing = {
  meta?: { url?: string; title?: string; description?: string; keywords?: string }
  seo?: { crawl?: boolean; sitemap?: boolean; llms?: boolean }
}
const design = binding.design as typeof binding.design & Publishing
export const meta = design.meta ?? {}
export const siteTitle = meta.title || binding.name
export const crawl = design.seo?.crawl !== false
export const sitemapEnabled = crawl && design.seo?.sitemap !== false
export const llmsEnabled = crawl && design.seo?.llms !== false
export const siteUrl = process.env.SITE_URL || meta.url
const configuredPages = Object.entries(titles).flatMap(([locale, entries]) =>
  isLocale(locale) ? Object.entries(entries).map(([path, title]) => ({
    path: localizeHref(path, locale), title: path === '/' && locale === DEFAULT_LOCALE ? siteTitle : title,
  })) : [])

export async function publishedPages() {
  const byPath = new Map(configuredPages.map(page => [page.path, page]))
  if (binding.product === 'sites') {
    for (const locale of LOCALE_CODES) {
      for (const article of await listArticles(locale)) {
        const path = localizeHref('/blog/' + article.slug, locale)
        if (!byPath.has(path)) byPath.set(path, { path, title: article.title })
      }
    }
  }
  return [...byPath.values()]
}
