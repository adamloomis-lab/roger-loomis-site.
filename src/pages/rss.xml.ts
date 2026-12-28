import { allPosts } from '../lib/posts';
import { site } from '../data/site';
const x = (s: string) => s.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);
export async function GET() {
  const posts = await allPosts();
  const items = posts.map((p) => `<item><title>${x(p.data.title)}</title><link>${site.url}/blog/${p.id}</link><guid isPermaLink="true">${site.url}/blog/${p.id}</guid><pubDate>${p.data.date.toUTCString()}</pubDate><category>${x(p.data.category)}</category><description>${x(p.data.description)}</description></item>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Roger Loomis: the blog</title><link>${site.url}/blog</link><atom:link href="${site.url}/rss.xml" rel="self" type="application/rss+xml"/><description>${x(site.description)}</description><language>en-us</language>\n${items}\n</channel></rss>`, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
}
