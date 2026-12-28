// Teaches the Ask Roger chat any posts it has not read yet.
//   npm run sync-chat            shows what would be added
//   npm run sync-chat -- --write adds it (this changes the live chat straight away)
// Needs the Netlify command line tool, signed in and linked to the site.
// The corpus holds the text of Roger's books: it stays in Netlify and is never saved here.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
const write = process.argv.includes('--write');
const dir = mkdtempSync(path.join(tmpdir(), 'roger-kb-'));
const file = path.join(dir, 'corpus.json');
const cli = (...a) => execFileSync('netlify', a, { stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 28 });
const key = (s) => s.toLowerCase().replace(/[^a-z0-9$]+/g, '');
try {
  cli('blobs:get', 'roger-kb', 'corpus', '-O', file);
  const kb = JSON.parse(readFileSync(file, 'utf8'));
  const have = new Set(kb.map((c) => key(c.source)));
  const added = [];
  let id = Math.max(...kb.map((c) => Number(c.id) || 0));
  for (const f of readdirSync('src/content/posts').filter((f) => f.endsWith('.md'))) {
    const [, fm, body] = readFileSync(`src/content/posts/${f}`, 'utf8').split(/^---$/m);
    const title = JSON.parse(fm.match(/^title: (.*)$/m)[1]);
    const source = `Blog: ${title}`;
    if (have.has(key(source))) continue;
    const text = body.replace(/^#+ /gm, '').replace(/^> /gm, '').replace(/[*_\\]/g, '').trim();
    let chunk = '';
    const out = [];
    for (const p of text.split(/\n\s*\n/)) { if (chunk && (chunk + p).length > 1100) { out.push(chunk); chunk = ''; } chunk += (chunk ? '\n\n' : '') + p.trim(); }
    if (chunk) out.push(chunk);
    out.forEach((t) => added.push({ id: ++id, source, kind: 'blog', text: t }));
  }
  const posts = [...new Set(added.map((c) => c.source))];
  console.log(`The chat knows ${kb.length} passages. ${posts.length ? `New to it: ${posts.join('; ')} (${added.length} passages).` : 'It has read every post.'}`);
  if (write && added.length) {
    writeFileSync(file, JSON.stringify([...kb, ...added]));
    cli('blobs:set', 'roger-kb', 'corpus', '--input', file, '--force');
    console.log('Done. The chat can answer from them now.');
  } else if (added.length) console.log('Nothing changed. Add -- --write to teach it these.');
} finally { rmSync(dir, { recursive: true, force: true }); }
