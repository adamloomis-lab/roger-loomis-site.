// Serves the finished site the way Netlify does: /about finds about.html.
// Chat, voice and forms need Netlify, so /api/* is passed to the live site when LIVE_API=1.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
const root = path.resolve(process.argv[2] ?? 'dist');
const port = Number(process.argv[3] ?? 5240);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json' };
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname.startsWith('/api/') && process.env.LIVE_API) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = await fetch('https://rogerloomis.us' + req.url, { method: req.method, headers: { 'content-type': req.headers['content-type'] ?? 'application/json' }, body: req.method === 'POST' ? Buffer.concat(chunks) : undefined });
    const h = { 'content-type': r.headers.get('content-type') ?? 'text/plain' }; if (r.headers.get('x-alm-stream')) h['x-alm-stream'] = '1';
    res.writeHead(r.status, h); for await (const c of r.body) res.write(c); return res.end();
  }
  let p = path.normalize(path.join(root, decodeURIComponent(url.pathname)));
  if (!p.startsWith(root)) { res.writeHead(403); return res.end(); }
  let code = 200;
  const file = async (q) => (await stat(q).catch(() => null))?.isFile() ? q : null;
  let f = (url.pathname === '/' ? null : await file(p)) ?? await file(p.replace(/\/$/, '') + '.html') ?? await file(path.join(p, 'index.html'));
  if (!f) { f = path.join(root, '404.html'); code = 404; }
  let body = await readFile(f);
  const ext = path.extname(f);
  const head = { 'content-type': types[ext] ?? 'application/octet-stream', 'cache-control': f.includes('_astro') || ext === '.woff2' ? 'max-age=31536000' : 'no-cache' };
  if (['.html', '.css', '.js', '.svg', '.xml', '.txt'].includes(ext) && /gzip/.test(req.headers['accept-encoding'] ?? '')) { body = gzipSync(body); head['content-encoding'] = 'gzip'; }
  res.writeHead(code, head); res.end(body);
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}`));
