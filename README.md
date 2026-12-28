# Roger Loomis website

The site at https://rogerloomis.us, built with [Astro](https://astro.build). Pushing to `main` publishes it through Netlify.

## Add a blog post

1. Copy any file in `src/content/posts/` and rename it. The file name becomes the address: `a-good-name.md` is `rogerloomis.us/blog/a-good-name`.
2. Fill in the top of the file (keep the quotation marks), then write the post underneath in plain text. A blank line starts a new paragraph, `## ` starts a heading, `> ` starts a Scripture quote.
3. Make its sharing picture, then look at it on your own computer:

```bash
npm run og
```

```bash
npm run dev
```

4. Commit and push. The blog page, home page, topic lists, sitemap and RSS feed update themselves.
5. Teach the Ask Roger chat the new post. The first command only shows what would be added. The second changes the live chat.

```bash
npm run sync-chat
```

```bash
npm run sync-chat -- --write
```

When several posts share a date, `order` decides which comes first (0 is the newest).

## Where things live

| What | Where |
|---|---|
| Menu, social links, church details, books | `src/data/site.ts` |
| Blog posts | `src/content/posts/` |
| Book previews, legal pages | `src/data/previews.json`, `src/data/legal.json` |
| Pages | `src/pages/` |
| Colors, type and layout | `src/styles/site.css` |
| The bowl on the home page | `src/scripts/bowl.js` |
| Ask Roger chat | `src/scripts/ask-roger.js`, `netlify/functions/ask-roger.mjs` |
| Reading chat answers aloud | `netlify/functions/tts.mjs`, `shared/speech.mjs` |

The chat's knowledge (Roger's books and posts) is stored in Netlify, not here, because it holds the full text of the books. Never commit it.

The `assets/` folder holds pictures and video from the old site. Nothing uses it and it is not published.

See `DESIGN.md` for the idea behind the look.
