// Publishes an approved feature: node collector/feature.mjs path/to/feature.json
// { "id": "kebab-case", "title": "", "deck": "", "date": "YYYY-MM-DD", "sport": "mma|bjj|striking|wrestling|taekwondo", "body": ["## Heading", "Paragraph", "- list item"], "sources": [["Name", "https://…"]] }
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { page, writeSitemap } from './guide.mjs';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export function check(f) {
  const bad = [];
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.id ?? '') || f.id === 'index') bad.push('id must be lowercase words joined by hyphens');
  for (const k of ['title', 'deck']) if (!f[k]?.trim()) bad.push(`${k} is missing`);
  if (!/^\d{4}-\d\d-\d\d$/.test(f.date ?? '') || isNaN(new Date(f.date))) bad.push('date must be YYYY-MM-DD');
  if (!['mma', 'bjj', 'striking', 'wrestling', 'taekwondo'].includes(f.sport)) bad.push('unknown sport');
  if (!f.body?.length) bad.push('body is empty');
  if (!(f.sources?.length >= 2) || f.sources.some(s => !s[0] || !/^https?:\/\//.test(s[1]))) bad.push('at least two sources with links are needed');
  return bad;
}
export function render(f) {
  const out = []; let ul = [];
  const flush = () => { if (ul.length) out.push(`<ul>${ul.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`); ul = []; };
  for (const b of f.body) { if (b.startsWith('- ')) { ul.push(b.slice(2)); continue; } flush(); out.push(b.startsWith('## ') ? `<h2>${esc(b.slice(3))}</h2>` : `<p>${esc(b)}</p>`); }
  flush();
  const d = new Date(f.date + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' });
  return `<p class="upd">Mat &amp; Cage, ${d}</p>\n${out.join('\n')}\n<h2>Sources</h2><ul>${f.sources.map(([n, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join('')}</ul>\n<p class="upd">Drafted with AI and approved by our editor before publishing. Spotted a mistake? <a href="contact.html">Tell us</a>.</p>`;
}
export async function publish(f) {
  const bad = check(f); if (bad.length) throw new Error(bad.join('; '));
  const at = p => new URL('../site/' + p, import.meta.url), shell = await readFile(at('contact.html'), 'utf8');
  const old = JSON.parse(await readFile(at('data/features.json'), 'utf8').catch(() => '[]'));
  const all = [{ id: f.id, t: f.title, x: f.deck, d: f.date, sp: f.sport }, ...old.filter(x => x.id !== f.id)].sort((a, b) => a.d < b.d ? 1 : -1);
  await mkdir(at('features/'), { recursive: true });
  await writeFile(at(`features/${f.id}.html`), page(shell, { title: f.title, deck: f.deck, body: render(f) }, f.id + '.html', 'features'));
  await writeFile(at('features/index.html'), page(shell, { title: 'Features', deck: 'Previews, explainers and profiles from Mat & Cage.', body: `<ul class="plain">${all.map(x => `<li><strong><a href="features/${x.id}.html">${esc(x.t)}</a></strong><span>${esc(x.x)}</span></li>`).join('')}</ul>` }, 'index.html', 'features'));
  await writeFile(at('data/features.json'), JSON.stringify(all, null, 1) + '\n');
  await writeSitemap();
}
if (process.argv[1]?.endsWith('feature.mjs')) { const f = JSON.parse(await readFile(process.argv[2], 'utf8')); await publish(f); console.log(`Published: ${f.title}`); }
