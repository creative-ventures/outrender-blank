import { routeFor, type Route } from '../route-locale'
import Content from '../content'
import { blogRoute } from '../blog'
import BlogContent from '../blog-content'
import project from '../../../.outrender-project.json'

export default async function Page({ params }: Route) {
  const { locale, page } = await routeFor(params)
  const blog = project.product === 'sites' ? blogRoute(page) : null
  return <main data-product={project.product}>{blog ? <BlogContent locale={locale} slug={blog.slug} /> : <Content locale={locale} page={page} />}</main>
}
