import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'>;

export async function allPosts() {
  const posts = await getCollection('posts');
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime() || a.data.order - b.data.order);
}

export const minutes = (p: Post) => Math.max(1, Math.round((p.body ?? '').split(/\s+/).length / 220));

export const fmtDate = (d: Date) => d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

export function related(p: Post, all: Post[], n = 3) {
  const same = all.filter((x) => x.id !== p.id && x.data.category === p.data.category);
  const rest = all.filter((x) => x.id !== p.id && x.data.category !== p.data.category);
  return [...same, ...rest].slice(0, n);
}
