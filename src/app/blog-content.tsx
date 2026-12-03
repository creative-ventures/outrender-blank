import Link from 'next/link'
import { notFound } from 'next/navigation'
import Markdown from 'react-markdown'
import { localizeHref, LOCALES, type Locale } from '@/locales/registry'
import { listArticles, readArticle } from './blog'

export default async function BlogContent({ locale, slug }: { locale: Locale; slug: string | null }) {
  const language = LOCALES[locale].htmlLang.split('-')[0]
  const title = ({ en: 'Blog', ru: 'Блог', zh: '博客', ar: 'المدونة' } as Record<string, string>)[language] ?? 'Blog'
  if (slug) {
    const article = await readArticle(locale, slug)
    if (!article) notFound()
    return <article className="core-blog">
      <Link href={localizeHref('/blog', locale)}>{title}</Link>
      <h1>{article.title}</h1>
      <Markdown skipHtml>{article.markdown}</Markdown>
    </article>
  }

  const articles = await listArticles(locale)
  if (!articles.length) notFound()
  return <section className="core-blog">
    <h1>{title}</h1>
    <ul>{articles.map(article => <li key={article.slug}>
      <Link href={localizeHref('/blog/' + article.slug, locale)}>{article.title}</Link>
    </li>)}</ul>
  </section>
}
