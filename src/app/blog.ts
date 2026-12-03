import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { LOCALES, type Locale } from '@/locales/registry'

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function directory(locale: Locale) {
  return path.join(process.cwd(), 'content', 'blog', LOCALES[locale].htmlLang)
}

export async function readArticle(locale: Locale, slug: string) {
  if (!slugPattern.test(slug)) return null
  let source: string
  try {
    source = await readFile(path.join(directory(locale), slug + '.md'), 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw error
  }
  const [heading, ...lines] = source.trim().split(/\r?\n/)
  if (!heading.startsWith('# ') || !heading.slice(2).trim()) return null
  return { slug, title: heading.slice(2).trim(), markdown: lines.join('\n').trim() }
}

export async function listArticles(locale: Locale) {
  let filenames: string[]
  try {
    filenames = await readdir(directory(locale))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
  const articles = await Promise.all(filenames.filter(name => name.endsWith('.md')).sort()
    .map(name => readArticle(locale, name.slice(0, -3))))
  return articles.filter(article => article !== null)
}

export function blogRoute(page: string) {
  if (page === '/blog') return { slug: null }
  const slug = page.startsWith('/blog/') ? page.slice('/blog/'.length) : ''
  return slugPattern.test(slug) ? { slug } : null
}
