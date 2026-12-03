import { crawl, sitemapEnabled, siteUrl } from '../site-settings'

export function GET(request: Request) {
  const sitemap = new URL('/sitemap.xml', siteUrl || request.url)
  const text = ['User-agent: *', crawl ? 'Allow: /' : 'Disallow: /']
  if (sitemapEnabled) text.push('Sitemap: ' + sitemap.href)
  return new Response(text.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
