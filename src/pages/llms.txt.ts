import { allPosts } from '../lib/posts';
import { books, site } from '../data/site';
export async function GET() {
  const posts = await allPosts();
  const c = site.church;
  return new Response(`# Roger Loomis

> ${site.description}

Roger Loomis is lead pastor and founder of ${c.name}, ${c.street}, ${c.city}, ${c.state} ${c.zip}. Sunday service is at 10:30 AM.

## Pages
- [About](${site.url}/about)
- [Books](${site.url}/books)
- [Blog](${site.url}/blog)
- [Invite Roger to speak](${site.url}/speaking)
- [Hear Roger in Jefferson, Ohio](${site.url}/church-in-jefferson-ohio)
- [Contact](${site.url}/contact)

## Books
${books.map((b) => `- [${b.title}](${site.url}/preview/${b.slug}): ${b.short}`).join('\n')}

## Blog posts
${posts.map((p) => `- [${p.data.title}](${site.url}/blog/${p.id}): ${p.data.description}`).join('\n')}
`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
