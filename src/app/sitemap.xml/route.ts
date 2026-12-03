import { publishedPages, siteUrl, sitemapEnabled } from '../site-settings'

export async function GET(request: Request) {
  if (!sitemapEnabled) return new Response(null, { status: 404 })
  const entries = (await publishedPages()).map(({path}) => {
    const url = new URL(path, siteUrl || request.url).href.replaceAll('&', '&amp;').replaceAll("'", '&apos;')
    return '<url><loc>' + url + '</loc></url>'
  })
  return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + entries.join('') + '</urlset>', { headers: { 'Content-Type': 'application/xml' } })
}
