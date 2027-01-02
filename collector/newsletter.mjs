// For beehiiv: node collector/newsletter.mjs issue.json paste.html --paste makes a plain page to select all, copy and paste into the editor (beehiiv adds its own header and footer).
// Turns an issue (JSON, kept outside this public repository until it is sent) into an email: node collector/newsletter.mjs issue.json out.html
// { "date", "subject", "preview", "intro", "sponsor"?: {name,text,url}, "stories": [{tag,title,text,watch,url,source}], "hits": [{text,url,source}], "number": [n,text], "term": [name,text], "quiz": [q,a] }
import { readFile, writeFile } from 'node:fs/promises';
import { load } from './guide.mjs';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const web = u => { if (!/^https:\/\//.test(u)) throw new Error('bad link: ' + u); return esc(u); };
const day = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const fmt = (d, o) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
const HEAD = "font-family:'Sofia Sans Extra Condensed','Arial Narrow',Impact,sans-serif;font-weight:900;line-height:1.05;margin:0;", TEXT = "font-family:'Sofia Sans',Helvetica,Arial,sans-serif;font-size:17px;line-height:1.5;margin:0;color:#111;";
const COLOR = { MMA: '#111111', 'Jiu-jitsu': '#1b4fd0', Boxing: '#d3202b', 'Muay Thai': '#d3202b', Kickboxing: '#d3202b', Wrestling: '#9a4a00', Judo: '#9a4a00', Taekwondo: '#b81a24' };
const row = (html, style = '') => `<tr><td style="padding:26px 28px 0;${style}">${html}</td></tr>`;
const h2 = t => `<h2 style="${HEAD}font-size:32px;color:#111;border-bottom:4px solid #ffcf1a;padding-bottom:6px;">${t}</h2>`;
const a = (u, t, s = 'color:#1b4fd0;') => `<a href="${web(u)}" ${s && `style="${s}"`}>${esc(t)}</a>`;

export function words(i) { return [i.intro, ...i.stories.flatMap(s => [s.title, s.text, s.watch]), ...i.hits.map(h => h.text), i.number?.[1], ...(i.term ?? []), ...(i.quiz ?? [])].join(' ').split(/\s+/).length; }
export function email(i, events, { logo = 'https://matandcage.com/assets/logo-email.png', footer = '' } = {}) {
  const to = day(i.date, 9), on = events.filter(e => (e.e || e.d) >= i.date && e.d <= to);
  const mins = Math.max(1, Math.round((words(i) + on.length * 12) / 200));
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(i.subject)}</title></head>
<body style="margin:0;background:#e9e9e6;"><div style="display:none;max-height:0;overflow:hidden;">${esc(i.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:20px 8px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;background:#ffffff;">
<tr><td style="background:#ffcf1a;padding:22px 28px 20px;"><a href="https://matandcage.com/"><img src="${logo}" alt="Mat &amp; Cage" width="250" style="display:block;border:0;width:250px;height:auto;"></a>
<h1 style="${HEAD}font-size:52px;color:#111;padding-top:16px;">Mat &amp; Cage Weekly</h1><p style="${TEXT}font-weight:700;">${esc(fmt(i.date, { weekday: 'long', month: 'long', day: 'numeric' }))}. Your week in martial arts, in ${mins} minutes.</p></td></tr>
${row(`<p style="${TEXT}font-size:18px;">${esc(i.intro)}</p>`)}
${i.sponsor ? row(`<div style="border:2px solid #111;padding:16px;"><p style="${TEXT}font-size:14px;color:#555;">Sponsored by ${esc(i.sponsor.name)}</p><p style="${TEXT}">${esc(i.sponsor.text)} ${a(i.sponsor.url, 'Learn more')}</p></div>`) : ''}
${row(h2('The main card'))}
${i.stories.map(s => row(`<p style="margin:0 0 8px;"><span style="font-family:Helvetica,Arial,sans-serif;font-size:13px;font-weight:700;color:#fff;background:${COLOR[s.tag] ?? '#111'};padding:3px 9px;">${esc(s.tag)}</span></p><h3 style="${HEAD}font-size:28px;">${a(s.url, s.title, 'color:#111;text-decoration:none;')}</h3><p style="${TEXT}padding-top:8px;">${esc(s.text)}</p>${s.watch ? `<p style="${TEXT}padding-top:8px;"><strong>What to watch:</strong> ${esc(s.watch)}</p>` : ''}<p style="${TEXT}padding-top:8px;font-size:15px;">${a(s.url, 'Read it at ' + s.source)}</p>`, 'padding-top:20px;')).join('\n')}
${row(h2('Quick hits') + i.hits.map(h => `<p style="${TEXT}padding:12px 0;border-bottom:1px solid #ddd;">${esc(h.text)} ${a(h.url, h.source)}</p>`).join(''))}
${on.length ? row(h2('On the calendar') + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${on.map(e => `<tr><td valign="top" width="76" style="${HEAD}font-size:24px;padding:12px 10px 12px 0;border-bottom:1px solid #ddd;">${esc(fmt(e.d < i.date ? i.date : e.d, { month: 'short', day: 'numeric' }))}</td><td style="${TEXT}padding:12px 0;border-bottom:1px solid #ddd;"><strong>${esc(e.n)}</strong><br><span style="font-size:15px;color:#555;">${esc([e.t || { mma: 'MMA', bjj: 'Jiu-jitsu' }[e.sp], e.p].filter(Boolean).join(', '))}</span></td></tr>`).join('')}</table><p style="${TEXT}padding-top:12px;font-size:15px;">${a('https://matandcage.com/#events', 'See the full calendar')}</p>`) : ''}
${i.number ? row(`<div style="background:#111;padding:22px;"><p style="${HEAD}font-size:76px;color:#ffcf1a;">${esc(i.number[0])}</p><p style="${TEXT}color:#fff;padding-top:6px;">${esc(i.number[1])}</p></div>`) : ''}
${i.term ? row(h2('Say it like a local') + `<p style="${TEXT}padding-top:12px;"><strong>${esc(i.term[0])}:</strong> ${esc(i.term[1])}</p>`) : ''}
${i.quiz ? row(h2('Quiz') + `<p style="${TEXT}padding-top:12px;">${esc(i.quiz[0])}</p><p style="${TEXT}padding-top:6px;font-size:15px;color:#555;">The answer is at the bottom.</p>`) : ''}
${row(`<p style="${TEXT}">Know someone who trains? Forward this to them. They can sign up at ${a('https://matandcage.com/newsletter.html', 'matandcage.com')}.</p>`)}
${i.quiz ? row(`<p style="${TEXT}font-size:15px;color:#555;">Quiz answer: ${esc(i.quiz[1])}</p>`) : ''}
<tr><td style="padding:26px 28px;"><div style="border-top:1px solid #ddd;padding-top:16px;"><p style="${TEXT}font-size:13px;color:#555;">Summaries are ours. Every story links to the outlet that reported it. Spotted a mistake? Reply and tell us.</p>${footer}</div></td></tr>
</table></td></tr></table></body></html>\n`;
}
/** The same issue as plain headings, text and links, without the title, so it pastes cleanly into an email editor. */
export function paste(i, events) {
  const to = day(i.date, 9), on = events.filter(e => (e.e || e.d) >= i.date && e.d <= to), p = h => `<p>${h}</p>`, h = t => `<h2>${t}</h2>`;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(i.subject)}</title><style>body{max-width:620px;margin:24px auto;padding:0 16px;font:17px/1.5 Helvetica,Arial,sans-serif;color:#111}</style></head><body>
${[p(esc(i.intro)),
  i.sponsor && p(`<strong>Sponsored by ${esc(i.sponsor.name)}:</strong> ${esc(i.sponsor.text)} ${a(i.sponsor.url, 'Learn more', '')}`),
  h('The main card'), ...i.stories.flatMap(s => [`<h3>${esc(s.title)}</h3>`, p(esc(s.text)), s.watch && p(`<strong>What to watch:</strong> ${esc(s.watch)}`), p(a(s.url, 'Read it at ' + s.source, ''))]),
  i.hits.length && h('Quick hits') + `<ul>${i.hits.map(x => `<li>${esc(x.text)} ${a(x.url, x.source, '')}</li>`).join('')}</ul>`,
  on.length && h('On the calendar') + `<ul>${on.map(e => `<li><strong>${esc(fmt(e.d < i.date ? i.date : e.d, { month: 'short', day: 'numeric' }))}:</strong> ${esc(e.n)}. ${esc([e.t || { mma: 'MMA', bjj: 'Jiu-jitsu' }[e.sp], e.p].filter(Boolean).join(', '))}</li>`).join('')}</ul>` + p(a('https://matandcage.com/#events', 'See the full calendar', '')),
  i.number && h('By the numbers') + p(`<strong>${esc(i.number[0])}:</strong> ${esc(i.number[1])}`),
  i.term && h('Say it like a local') + p(`<strong>${esc(i.term[0])}:</strong> ${esc(i.term[1])}`),
  i.quiz && h('Quiz') + p(esc(i.quiz[0])),
  p(`Know someone who trains? Forward this to them. They can sign up at ${a('https://matandcage.com/newsletter.html', 'matandcage.com', '')}.`),
  i.quiz && p(`Quiz answer: ${esc(i.quiz[1])}`),
  p('Summaries are ours. Every story links to the outlet that reported it. Spotted a mistake? Reply and tell us.')].filter(Boolean).join('\n')}
</body></html>\n`;
}
if (process.argv[1]?.endsWith('newsletter.mjs')) {
  const i = JSON.parse(await readFile(process.argv[2], 'utf8')), { events } = await load();
  await writeFile(process.argv[3], process.argv[4] === '--paste' ? paste(i, events) : email(i, events, { logo: process.argv[4] })); console.log(`${i.subject}: ${words(i)} words`);
}
