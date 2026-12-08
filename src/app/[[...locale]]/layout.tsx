import type { CSSProperties, ReactNode } from 'react'
import { routeFor, type Route } from '../route-locale'
import { LOCALES } from '@/locales/registry'
import CursorMarquee from '@/components/CursorMarquee'
import DragCursor from '@/components/DragCursor'
import MagneticCursor from '@/components/MagneticCursor'
import { Theme } from '../theme'
import { StarterHeader, StarterFooter } from '../site-chrome'
import settings from '../../../.outrender-project.json'
import '../core.css'
import '../section-background.css'
import '../magnetic-cursor.css'
import '../cursor-marquee-fonts.css'
import '../cursor-marquee.css'
import '../drag-cursor.css'

import type { Metadata } from 'next'
import cards from '../brand-routes.json'
import { crawl, meta, siteTitle, siteUrl } from '../site-settings'
import { localizeHref } from '@/locales/registry'
import { blogRoute, readArticle } from '../blog'

export async function generateMetadata({ params }: Route): Promise<Metadata> {
  const { locale, page } = await routeFor(params)
  const routes = cards as Record<string, Record<string, { title: string; url: string; width: number; height: number }>>
  const card = routes[locale]?.[page]
  const language = LOCALES[locale].htmlLang.split('-')[0]
  const homeArtwork = language === 'ru' ? '/og/ru/home.png' : '/og/en/home.png'
  const image = card ?? (settings.product === 'sites' && page === '/' ? { url: homeArtwork, width: 1600, height: 1000 } : undefined)
  const blog = settings.product === 'sites' ? blogRoute(page) : null
  const article = blog?.slug ? await readArticle(locale, blog.slug) : null
  const title = page === '/' ? card?.title || meta.title || siteTitle : card?.title || article?.title || siteTitle
  const alternates = blog?.slug ? (await Promise.all(Object.values(LOCALES).map(async language =>
    await readArticle(language.code, blog.slug!) ? language : null))).filter(language => language !== null) : Object.values(LOCALES)
  const canonical = siteUrl ? new URL(localizeHref(page, locale), siteUrl) : undefined
  return {
    metadataBase: siteUrl ? new URL(siteUrl) : undefined,
    title, description: meta.description || undefined,
    keywords: meta.keywords?.split(',').map(word => word.trim()).filter(Boolean),
    alternates: { canonical, languages: siteUrl ? Object.fromEntries(alternates.map(l => [l.htmlLang, new URL(localizeHref(page, l.code), siteUrl)])) : undefined },
    robots: { index: crawl, follow: crawl },
    icons: { icon: '/favicon.svg', apple: '/apple-touch-icon.png', shortcut: '/favicon.ico' },
    manifest: '/site.webmanifest',
    openGraph: { title, siteName: siteTitle, description: meta.description, url: canonical, images: image ? [{ url: image.url, width: image.width, height: image.height }] : undefined },
    twitter: { card: 'summary_large_image', title, description: meta.description, images: image ? [image.url] : undefined },
  }
}

export default async function Layout({ children, params }: Route & { children: ReactNode }) {
  const { locale, page } = await routeFor(params)
  return (
    <html lang={LOCALES[locale].htmlLang} dir={LOCALES[locale].dir} suppressHydrationWarning style={settings.tokens as CSSProperties}>
      {settings.fontStylesheet && <link rel="stylesheet" href={settings.fontStylesheet} precedence="default" />}
      <body>
        <Theme initial={settings.design.theme} locale={locale} page={page} showControls={settings.product === 'slides'}>
          {settings.product === 'sites' && <StarterHeader locale={locale} page={page} />}
          {children}
          {settings.product === 'sites' && <StarterFooter locale={locale} page={page} />}
        </Theme>
        {settings.product === 'sites' && <><MagneticCursor /><CursorMarquee /><DragCursor /></>}
      </body>
    </html>
  )
}
