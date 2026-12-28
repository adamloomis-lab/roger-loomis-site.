import { defineConfig } from 'astro/config';

// Every page is written as a flat file (blog/pamela.html), which Netlify serves at
// /blog/pamela. That keeps every address the old site used.
export default defineConfig({
  site: 'https://rogerloomis.us',
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'never' },
  image: { responsiveStyles: false },
  devToolbar: { enabled: false },
});
