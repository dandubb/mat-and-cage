import { readFile, writeFile } from 'node:fs/promises';
import { parseFeed, english, triage, place, merge, toLines } from './lib.mjs';
import { summarize } from './summarize.mjs';
import { writeGuide, load } from './guide.mjs';

const at = p => new URL(p, import.meta.url);
const read = async (p, or) => { try { return JSON.parse(await readFile(at(p), 'utf8')); } catch (e) { if (or !== undefined && e.code === 'ENOENT') return or; throw e; } };
const cfg = await read('feeds.json'), archive = await read('../site/data/articles.json'), site = await read('../site/data/site.json'), held = await read('held.json', []);
const known = new Set([...archive.flatMap(a => [a.u, ...(a.also ?? []).map(x => x.u)]), ...held.map(h => h.u)]);

let ok = 0; const fresh = [];
for (const f of cfg.feeds) {
  try {
    const r = await fetch(f.url, { headers: { 'user-agent': 'MatAndCage/1.0 (+https://matandcage.com)' }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const items = parseFeed(await r.text()).filter(i => !known.has(i.u) && Date.now() - new Date(i.d) < 90 * 864e5); // some feeds go back years
    ok++;
    let kept = 0;
    for (const i of items) {
      if (f.english && !english(i)) continue;
      const verdict = triage(i, cfg, f);
      if (verdict === 'hold') held.push({ u: i.u, t: i.t, d: i.d, s: f.source });
      if (verdict !== 'publish') continue;
      const a = { u: i.u, t: i.t, d: i.d, s: f.source, ...place(i, cfg, f), l: f.lang, x: '' };
      // noai: the outlet's robots.txt turns away AI tools, so its text never goes to the summarizer
      if (!f.noai) try { a.x = await summarize({ ...a, body: i.body }); } catch (e) { console.warn(`  ${e.message}`); }
      fresh.push(a); kept++;
    }
    console.log(`${f.source}: ${kept} new, ${items.length - kept} skipped or held`);
  } catch (e) { console.warn(`${f.source}: ${e.message}`); }
}
if (!ok) { console.error('No feed could be read. Nothing was changed.'); process.exit(1); }
const added = merge(archive, fresh);
site.updated = new Date().toISOString();
await writeFile(at('../site/data/articles.json'), toLines(archive));
await writeFile(at('../site/data/site.json'), JSON.stringify(site, null, 1) + '\n');
await writeFile(at('held.json'), JSON.stringify(held, null, 1) + '\n');
console.log(`${added} stories added, ${archive.length} in the archive, ${held.length} held for review`);
try { console.log(`guide: ${(await writeGuide(await load()))?.title ?? 'nothing to write'}`); } catch (e) { console.warn(`guide: ${e.message}`); }
