import { llmsEnabled, meta, publishedPages, siteTitle, siteUrl } from '../site-settings'

export async function GET(request: Request) {
  if (!llmsEnabled) return new Response(null, { status: 404 })
  const links = (await publishedPages()).map(({path,title}) => '- [' + title + '](' + new URL(path, siteUrl || request.url).href + ')')
  const text = ['# ' + siteTitle, meta.description && '> ' + meta.description, '## Pages', links.join('\n')].filter(Boolean)
  return new Response(text.join('\n\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
