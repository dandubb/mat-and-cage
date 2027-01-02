import { XMLParser } from 'fast-xml-parser';

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…' };
export const decode = s => String(s ?? '')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&([a-z]+);/gi, (m, n) => NAMED[n.toLowerCase()] ?? m);
export const plain = s => decode(decode(s).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

export function cleanUrl(u) {
  try {
    const x = new URL(String(u).trim());
    if (!/^https?:$/.test(x.protocol)) return null;
    for (const k of [...x.searchParams.keys()]) if (/^(utm_|fbclid|gclid)/.test(k)) x.searchParams.delete(k);
    x.hash = '';
    return x.href;
  } catch { return null; }
}

/** RSS or Atom text -> [{u, t, d, body}] */
export function parseFeed(xml) {
  const doc = new XMLParser({ ignoreAttributes: false, processEntities: false, isArray: n => n === 'item' || n === 'entry' }).parse(xml);
  const txt = v => (v && typeof v === 'object' ? v['#text'] : v) ?? '';
  const items = doc.rss?.channel?.item ?? doc.feed?.entry;
  if (!items) throw new Error('not an RSS or Atom feed');
  return items.flatMap(i => {
    const link = Array.isArray(i.link) ? i.link.find(l => l['@_rel'] === 'alternate') ?? i.link[0] : i.link;
    const u = cleanUrl(decode(link?.['@_href'] ?? txt(link)));
    const date = new Date(txt(i.pubDate) || txt(i.published) || txt(i.updated));
    const t = plain(txt(i.title));
    if (!u || !t || isNaN(date)) return [];
    return [{ u, t, d: date.toISOString(), body: plain(txt(i['content:encoded']) || txt(i.content) || txt(i.description) || txt(i.summary)).slice(0, 4000) }];
  });
}

const has = (text, words) => words.some(w => text.includes(w));
/** A feed can add its own `skip` words, and `need` words of which the headline or text must have one. */
export function triage(a, cfg, feed = {}) {
  const t = ` ${a.t.toLowerCase()} `;
  if (has(t, feed.skip ?? []) || (feed.need && !has(`${t}${(a.body ?? '').toLowerCase()} `, feed.need))) return 'skip';
  if (has(t, cfg.skip)) return 'skip';
  if (has(t, cfg.hold)) return 'hold';
  return 'publish';
}
/** For outlets that post every story twice: is this the English copy? */
export function english(a) {
  const t = ` ${(a.t + ' ' + a.body).toLowerCase()} `, n = re => (t.match(re) ?? []).length;
  return n(/(?<= )(the|of|and|to|in|at|with|for|as)(?= )/g) > n(/(?<= )(el|la|los|las|de|del|en|que|por|para|un|una|y|será|su)(?= )/g);
}

/** Which sport and section a story belongs to. `route` moves a story when its headline names another sport. */
export function place(a, cfg, feed) {
  const t = ` ${a.t.toLowerCase().replace(/'/g, '’')} `;
  // A promotion that runs several sports: go by the headline, then by what the story mentions first.
  if (feed.mixed) {
    const pick = text => feed.mixed.map(m => [Math.min(...m.words.map(w => text.indexOf(w)).filter(i => i >= 0)), m]).filter(x => x[0] < Infinity).sort((x, y) => x[0] - y[0])[0]?.[1];
    const m = pick(t) ?? pick(` ${(a.body ?? '').toLowerCase()} `);
    return m ? { sp: m.sport, c: m.c ?? place({ t: a.t }, cfg, { sport: m.sport }).c } : { sp: feed.sport, c: feed.section };
  }
  // Outlets that cover one sport keep their own stories, except jiu-jitsu outlets writing about judo or wrestling.
  const routed = feed.sport === 'mma' ? cfg.route.find(r => has(t, r.words))
    : feed.sport === 'bjj' && !has(t, cfg.route[0].words) && !t.includes('mma') ? cfg.route.find(r => r.sport === 'wrestling' && has(t, r.words)) : null;
  const sp = routed?.sport ?? feed.sport;
  if (feed.section && sp === feed.sport) return { sp, c: feed.section };
  const rules = cfg.sections[sp] ?? {};
  return { sp, c: Object.keys(rules).find(k => has(t, rules[k])) ?? cfg.fallback[sp] };
}

const STOP = new Set('the a an and or of in on to for with his her he she is are at after from that this says bjj jiu jitsu why how not it its be will by as'.split(' '));
const words = t => new Set(t.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w)));
/** Same story from another outlet: 60% of the shorter headline's words shared, within two days. */
export function sameStory(a, b) {
  if (a.s === b.s || a.l !== b.l || Math.abs(new Date(a.d) - new Date(b.d)) > 2 * 864e5) return false;
  const x = words(a.t), y = words(b.t), small = Math.min(x.size, y.size);
  return small >= 4 && [...x].filter(w => y.has(w)).length / small >= 0.6;
}

/** Adds new items to the archive without touching existing stories. */
export function merge(archive, fresh) {
  const seen = new Set(archive.flatMap(a => [a.u, ...(a.also ?? []).map(x => x.u)]));
  let added = 0;
  for (const a of fresh) {
    if (seen.has(a.u)) continue;
    seen.add(a.u); added++;
    const twin = archive.find(b => sameStory(a, b));
    if (twin) (twin.also ??= []).push({ s: a.s, u: a.u });
    else archive.push(a);
  }
  const time = a => new Date(a.d.length === 10 ? a.d + 'T12:00:00Z' : a.d);
  archive.sort((a, b) => time(b) - time(a));
  return added;
}
export const toLines = list => '[\n' + list.map(a => JSON.stringify(a)).join(',\n') + '\n]\n';
