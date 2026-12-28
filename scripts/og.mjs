// Makes the picture people see when a page is shared: `npm run og` after adding a post.
// Only draws the ones that are missing. Add --all to redraw every card.
import { chromium } from 'playwright';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { bead, branches, crack, halves } from '../src/lib/seam.ts';
const all = process.argv.includes('--all');
const b64 = (f, t) => `data:${t};base64,${readFileSync(f).toString('base64')}`;
const font = b64('public/fonts/bodoni-moda-400_700-normal.woff2', 'font/woff2');
const body = b64('public/fonts/atkinson-200_800-normal.woff2', 'font/woff2');
const man = b64('src/assets/roger-portrait.png', 'image/png');
const jobs = [{ id: 'home', title: 'Roger Loomis', sub: 'Pastor, author and speaker' }];
for (const f of readdirSync('src/content/posts').filter((f) => f.endsWith('.md'))) {
  const t = readFileSync(`src/content/posts/${f}`, 'utf8');
  const g = (k) => { const m = t.match(new RegExp(`^${k}: (.*)$`, 'm')); return m ? JSON.parse(m[1]) : ''; };
  jobs.push({ id: f.slice(0, -3), title: g('title'), sub: `From the blog of ${g('author') || 'Roger Loomis'}`.replace('blog of Isabella Oeffner', 'Roger Loomis blog, by Isabella Oeffner') });
}
mkdirSync('public/og', { recursive: true });
const todo = jobs.filter((j) => all || !existsSync(`public/og/${j.id}.jpg`));
if (!todo.length) { console.log('Every page already has its picture.'); process.exit(0); }
const html = ({ id, title, sub }) => {
  const W = 1200, H = 630, thru = [[0, 452], [420, 470], [780, 440], [1200, 492]];
  const p = crack(thru, id, 15, 48), cut = halves(p, W, H), tw = branches(p, id, 6, 110);
  const n = title.length, size = n < 14 ? 168 : n < 24 ? 122 : n < 36 ? 98 : 80;
  return `<style>@font-face{font-family:B;src:url(${font});font-weight:400 700}@font-face{font-family:A;src:url(${body});font-weight:200 800}
  *{margin:0}body{width:1200px;height:630px;position:relative;overflow:hidden;background:radial-gradient(90% 90% at 18% 10%,#fdfdfc,#eff1ef 48%,#d5dad7)}
  h1{position:absolute;left:64px;top:52px;width:${n < 14 ? 760 : 720}px;font:500 ${size}px/.93 B;letter-spacing:-.035em;color:#1b1d1f;text-wrap:balance}
  .m{position:absolute;right:-8px;top:46px;height:600px}.b{position:absolute;inset:0;clip-path:${cut.b};background:linear-gradient(100deg,#f3f4f2,#dfe2df 60%,#cfd4d1)}
  p{position:absolute;left:66px;bottom:50px;font:600 32px/1.2 A;color:#1b1d1f}svg{position:absolute;inset:0;overflow:visible}</style>
  <h1>${title}</h1><img class="m" src="${man}"><div class="b"></div><svg width="${W}" height="${H}"><defs><linearGradient id="g" x2="1200" y2="300" gradientUnits="userSpaceOnUse"><stop stop-color="#9a7024"/><stop offset=".15" stop-color="#d9b45f"/><stop offset=".3" stop-color="#b07f2a"/><stop offset=".45" stop-color="#e9cd86"/><stop offset=".6" stop-color="#b5862f"/><stop offset=".78" stop-color="#d8b25a"/><stop offset="1" stop-color="#94691f"/></linearGradient></defs><g fill="url(#g)"><path d="${bead(p, id, 5, 14)}"/>${tw.map((t, i) => `<path d="${bead(t, id + i, 2, 6, 'end')}"/>`).join('')}</g></svg><p>${sub}</p>`;
};
const br = await chromium.launch();
const lanes = 4;
await Promise.all(Array.from({ length: lanes }, async (_, k) => {
  const page = await br.newPage({ viewport: { width: 1200, height: 630 } });
  for (const j of todo.filter((_, i) => i % lanes === k)) {
    await page.setContent(html(j)); await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `public/og/${j.id}.jpg`, type: 'jpeg', quality: 82 });
  }
}));
await br.close();
console.log(`Made ${todo.length} pictures in public/og`);
