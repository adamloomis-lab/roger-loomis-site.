import { allPosts } from '../lib/posts';
import { books, site } from '../data/site';
export async function GET() {
  const posts = await allPosts();
  const day = (d: Date) => d.toISOString().slice(0, 10);
  const newest = day(posts[0].data.date);
  const pages: [string, string?][] = [['/', newest], ['/blog', newest], ['/books'], ...books.map((b) => [`/preview/${b.slug}`] as [string]), ['/about'], ['/speaking'], ['/church-in-jefferson-ohio'], ['/contact'], ...posts.map((p) => [`/blog/${p.id}`, day(p.data.date)] as [string, string]), ['/privacy'], ['/terms'], ['/accessibility']];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(([u, d]) => `<url><loc>${site.url}${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>`, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
}
