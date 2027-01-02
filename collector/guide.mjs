// Writes the weekly fight guide from our own calendar, results and story archive. No AI: every line comes from the data files.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const SITE = 'https://matandcage.com';
const label = e => e.t || { mma: 'MMA', bjj: 'Jiu-jitsu', striking: 'Boxing', wrestling: 'Wrestling', taekwondo: 'Taekwondo' }[e.sp];
const inline = s => /^(MMA|Muay Thai|ONE|WFL)/.test(s) ? s : s.toLowerCase();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const url = u => /^https?:\/\//.test(u) ? esc(u) : '#';
const flat = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, "'").toLowerCase();
const day = (d, n = 0) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const fmt = (d, o) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
const md = d => fmt(d, { month: 'long', day: 'numeric' });
const span = (a, b) => a === b ? md(a) : a.slice(0, 7) === b.slice(0, 7) ? `${md(a)}–${+b.slice(8)}` : `${md(a)}–${md(b)}`;
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
const num = n => NUM[n] ?? String(n);
const ext = (u, t) => `<a href="${url(u)}" target="_blank" rel="noopener">${esc(t)}</a>`;

/** The Friday that opens the current edition, in US Eastern time. */
export function edition(now = new Date()) {
  const today = now.toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
  return day(today, -((new Date(today + 'T12:00:00Z').getUTCDay() + 2) % 7));
}

/** Full names worth counting: fighters on the calendar, champions and profiled athletes. */
export function roster({ events, athletes }) {
  const names = new Map(), add = (n, id) => { n = n?.trim(); if (n && /^\S+ \S+/.test(n) && (!names.has(flat(n)) || id)) names.set(flat(n), { n, id }); };
  for (const e of events) if (!e.n.includes(':')) { const m = e.n.split(/ vs\.? /); if (m.length === 2) m.forEach(x => add(x.replace(/ \d+$/, ''))); }
  for (const c of athletes.ufc?.r ?? []) add(c.n);
  for (const h of athletes.holders) for (const r of h.r) add(r.at(-1));
  for (const a of athletes.athletes) add(a.n, a.id);
  return [...names].map(([k, v]) => ({ k, ...v }));
}

export function build({ events, results, articles, athletes, sources }, from) {
  const to = day(from, 9), iso = a => a.d.slice(0, 10);
  const on = events.filter(e => e.d <= to && (e.e || e.d) >= from).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (b.m || 0) - (a.m || 0));
  const done = results.filter(r => r.d && r.d >= day(from, -8) && r.d <= to).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0);
  const later = events.filter(e => e.m && e.d > to).slice(0, 5);
  const recent = articles.filter(a => a.l === 'en' && iso(a) >= day(from, -7) && iso(a) <= to);
  const talk = roster({ events, athletes }).map(p => {
    const hit = recent.filter(a => flat(a.t).includes(p.k));
    return { ...p, hit, out: new Set(hit.flatMap(a => [a.s, ...(a.also ?? []).map(x => x.s)])).size };
  }).filter(p => p.hit.length > 1).sort((a, b) => b.hit.length - a.hit.length || b.out - a.out || (a.n < b.n ? -1 : 1)).slice(0, 6);
  if (!on.length && !done.length) return null;
  const sports = [...new Set(on.map(e => inline(label(e))))];
  const title = `Fight guide: ${span(from, to)}`;
  const deck = on.length
    ? `${num(on.length)} ${on.length === 1 ? 'event' : 'events'} to follow in ${list(sports)}, starting with ${on[0].n}${on[0].p ? ' in ' + on[0].p : ''}.`
    : `A quiet stretch on the calendar. Here is what just happened and what comes next.`;
  const groups = Object.entries(Object.groupBy(on, e => e.d < from ? from : e.d));
  const body = [
    on.length && `<h2>On the calendar</h2>` + groups.map(([d, L]) => `<h3>${esc(fmt(d, { weekday: 'long', month: 'long', day: 'numeric' }))}</h3><ul class="plain">${L.map(e => `<li><strong>${ext(e.h, e.n)}</strong><span>${esc([label(e), e.p].filter(Boolean).join(', '))}${e.e ? `. Runs until ${esc(md(e.e))}` : ''}.${e.x ? ' ' + esc(e.x) : ''}</span></li>`).join('')}</ul>`).join(''),
    done.length && `<h2>What just happened</h2><ul class="plain">${done.map(r => `<li><strong>${ext(r.h, r.n)}</strong><span>${esc(md(r.d))}. ${esc(r.r.join('. '))}.</span></li>`).join('')}</ul>`,
    talk.length && `<h2>Who made headlines</h2><p>Names that came up most in the ${recent.length} English headlines we collected since ${esc(md(day(from, -7)))}.</p><ul class="plain">${talk.map(p => `<li><strong>${p.id ? `<a href="./#athlete-${esc(p.id)}">${esc(p.n)}</a>` : esc(p.n)}</strong><span>${p.hit.length} headlines from ${p.out} ${p.out === 1 ? 'outlet' : 'outlets'}. Latest: ${ext(p.hit[0].u, p.hit[0].t)} (${esc(sources[p.hit[0].s]?.n ?? p.hit[0].s)})</span></li>`).join('')}</ul>`,
    later.length && `<h2>Save the date</h2><ul class="plain">${later.map(e => `<li><strong>${ext(e.h, e.n)}</strong><span>${esc(e.e ? span(e.d, e.e) : md(e.d))}${e.p ? `, ${esc(e.p)}` : ''}.</span></li>`).join('')}</ul>`,
  ].filter(Boolean).join('\n');
  return { id: from, title, deck, body };
}

const head = (title, deck, path, dir) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<base href="../">
<title>${esc(title)} | Mat &amp; Cage</title>
<meta name="description" content="${esc(deck)}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="canonical" href="${SITE}/${dir}/${path}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(deck)}"><meta property="og:type" content="article"><meta property="og:url" content="${SITE}/${dir}/${path}"><meta property="og:image" content="${SITE}/assets/banner.png"><meta name="twitter:card" content="summary_large_image">
`;
/** Wraps a guide in the same header and footer as the contact page. */
export function page(shell, { title, deck, body }, path, dir = 'guides') {
  const rest = shell.slice(shell.indexOf('<link rel="icon"')), cut = rest.indexOf('<main>'), end = rest.indexOf('</main>');
  return head(title, deck, path, dir) + rest.slice(0, cut) + `<main>\n<div class="belt page cloth"><div class="w"><h1><span class="thread">${esc(title)}</span></h1><p>${esc(deck)}</p><div class="bar cloth" aria-hidden="true"></div></div></div>\n<div class="w text">\n${body}\n</div>\n` + rest.slice(end);
}

export async function writeSitemap() {
  const at = p => new URL('../site/' + p, import.meta.url), ids = async f => JSON.parse(await readFile(at(`data/${f}.json`), 'utf8').catch(() => '[]')).map(x => `${f}/${x.id}.html`);
  const [g, f] = [await ids('guides'), await ids('features')];
  const paths = ['', 'contact.html', 'privacy.html', 'newsletter.html', 'guides/index.html', ...g, ...(f.length ? ['features/index.html', ...f] : [])];
  await writeFile(at('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map(p => `<url><loc>${SITE}/${p}</loc></url>`).join('')}</urlset>\n`);
  await writeFile(at('robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
}

export async function writeGuide(data, now = new Date()) {
  const at = p => new URL('../site/' + p, import.meta.url), g = build(data, edition(now));
  const all = JSON.parse(await readFile(at('data/guides.json'), 'utf8').catch(() => '[]'));
  if (!g) return null;
  const shell = await readFile(at('contact.html'), 'utf8');
  const guides = [{ id: g.id, t: g.title, x: g.deck }, ...all.filter(x => x.id !== g.id)].sort((a, b) => a.id < b.id ? 1 : -1);
  await mkdir(at('guides/'), { recursive: true });
  const note = `<p class="upd">Mat &amp; Cage puts this guide together automatically from its own calendar, results and headline archive. A new one comes out every Friday. Dates can change, so check the event link before you travel. <a href="guides/index.html">Past guides</a>. Spotted a mistake? <a href="contact.html">Tell us</a>.</p>`;
  await writeFile(at(`guides/${g.id}.html`), page(shell, { ...g, body: g.body + '\n' + note }, g.id + '.html'));
  await writeFile(at('guides/index.html'), page(shell, { title: 'Fight guides', deck: 'The week’s fights, results and most talked-about names, every Friday.', body: `<ul class="plain">${guides.map(x => `<li><strong><a href="guides/${x.id}.html">${esc(x.t)}</a></strong><span>${esc(x.x)}</span></li>`).join('')}</ul>` }, 'index.html'));
  await writeFile(at('data/guides.json'), JSON.stringify(guides, null, 1) + '\n');
  await writeSitemap();
  return g;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop()) && process.argv[1].endsWith('guide.mjs')) console.log((await writeGuide(await load()))?.title ?? 'Nothing to write');
export async function load() {
  const r = async f => JSON.parse(await readFile(new URL(`../site/data/${f}.json`, import.meta.url), 'utf8'));
  const [events, site, articles, athletes] = await Promise.all(['events', 'site', 'articles', 'athletes'].map(r));
  return { events, results: site.results, sources: site.sources, articles, athletes };
}
