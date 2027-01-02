import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseFeed, english, triage, place, merge, cleanUrl } from './lib.mjs';
import { summarize } from './summarize.mjs';
const cfg = JSON.parse(readFileSync(new URL('feeds.json', import.meta.url)));
const rss = `<?xml version="1.0"?><rss><channel><item><title>Danaher&#8217;s &lt;b&gt;Guard&lt;/b&gt; &amp; Grips</title><link>https://a.com/x/?utm_source=rss&#038;p=1</link><pubDate>Thu, 31 Dec 2026 12:00:00 +0000</pubDate><description><![CDATA[<p>Hello &#8220;there&#8221;</p>]]></description></item><item><title>Bad</title><link>javascript:alert(1)</link><pubDate>Thu, 31 Dec 2026 12:00:00 +0000</pubDate></item></channel></rss>`;
test('parses RSS, decodes text, drops unsafe links', () => {
  const r = parseFeed(rss);
  assert.equal(r.length, 1); assert.equal(r[0].t, 'Danaher’s Guard & Grips'); assert.equal(r[0].u, 'https://a.com/x/?p=1'); assert.equal(r[0].body, 'Hello “there”');
});
test('parses Atom', () => {
  const r = parseFeed(`<feed><entry><title>T</title><link rel="alternate" href="https://a.com/y"/><updated>2026-12-31T00:00:00Z</updated></entry></feed>`);
  assert.equal(r[0].u, 'https://a.com/y');
});
test('rejects a web page served in place of a feed', () => assert.throws(() => parseFeed('<html><body>no</body></html>')));
test('holds criminal allegations, skips off-topic', () => {
  assert.equal(triage({ t: 'Coach Arrested In Texas' }, cfg), 'hold');
  assert.equal(triage({ t: 'Looksmaxxer Claims Gyms Are Bad' }, cfg), 'skip');
  assert.equal(triage({ t: 'Polaris 41 Card Announced' }, cfg), 'publish');
});
test('sorts into sport and section', () => {
  const bjj = { sport: 'bjj' }, mma = { sport: 'mma' };
  assert.deepEqual(place({ t: 'Polaris 40 Full Results' }, cfg, bjj), { sp: 'bjj', c: 'competition' });
  assert.deepEqual(place({ t: 'IBJJF Rulebook Update' }, cfg, bjj), { sp: 'bjj', c: 'rules' });
  assert.deepEqual(place({ t: 'UFC 336 Adds Title Fight' }, cfg, mma), { sp: 'mma', c: 'ufc' });
  assert.deepEqual(place({ t: 'RIZIN Books Hawaii Show' }, cfg, mma), { sp: 'mma', c: 'leagues' });
  assert.deepEqual(place({ t: 'Veteran Announces Retirement' }, cfg, mma), { sp: 'mma', c: 'news' });
  assert.equal(place({ t: 'UFC BJJ 15 Adds Two Matches' }, cfg, mma).sp, 'bjj');
  assert.deepEqual(place({ t: 'Champion Signs For RAF 19 Main Event' }, cfg, mma), { sp: 'wrestling', c: 'wrestling' });
  assert.deepEqual(place({ t: 'Jake Paul Returns To Boxing' }, cfg, mma), { sp: 'striking', c: 'boxing' });
  assert.deepEqual(place({ t: 'K-1 World MAX Results' }, cfg, mma), { sp: 'striking', c: 'kick' });
  assert.deepEqual(place({ t: 'Jake Paul’s MVP Signs PFL Champion' }, cfg, mma), { sp: 'mma', c: 'leagues' });
  assert.deepEqual(place({ t: 'Olympic Judoka Retires' }, cfg, bjj), { sp: 'wrestling', c: 'judo' });
  assert.deepEqual(place({ t: 'BJJ Coach Says Judo Helps' }, cfg, bjj).sp, 'bjj');
  assert.deepEqual(place({ t: 'National Randori Dates Announced' }, cfg, { sport: 'wrestling', section: 'judo' }), { sp: 'wrestling', c: 'judo' });
});
test('merge keeps the archive, skips repeats, joins the same story', () => {
  const d = '2026-12-31T00:00:00Z', old = { u: 'https://a/1', t: 'Gordon Ryan Returns Against Felipe Pena In Austin', d, s: 'a', l: 'en' };
  const list = [old];
  const fresh = [{ ...old }, { u: 'https://b/1', t: 'Felipe Pena Faces Gordon Ryan: Austin Date Set', d, s: 'b', l: 'en' }, { u: 'https://b/2', t: 'New Triangle Variation Explained Step By Step', d, s: 'b', l: 'en' }];
  assert.equal(merge(list, fresh), 2); assert.equal(list.length, 2);
  assert.deepEqual(list.find(a => a.u === old.u).also, [{ s: 'b', u: 'https://b/1' }]);
  assert.equal(merge(list, fresh), 0);
});
test('summary: used when good, dropped when NONE', async () => {
  const reply = text => async () => ({ ok: true, json: async () => ({ content: [{ type: 'text', text }] }) }), a = { t: 'T', body: 'x'.repeat(300) };
  assert.equal(await summarize(a, { key: 'k', fetchFn: reply('A fact.') }), 'A fact.');
  assert.equal(await summarize(a, { key: 'k', fetchFn: reply('NONE') }), '');
  assert.equal(await summarize(a, { key: '' }), '');
});
test('taekwondo and Muay Thai sources', () => {
  const feed = s => cfg.feeds.find(f => f.source === s), one = feed('onefc');
  assert.deepEqual(place({ t: 'Muaythai X Opens The Season' }, cfg, feed('ifma')), { sp: 'striking', c: 'kick' });
  assert.deepEqual(place({ t: 'Rodtang: What Is Next', body: 'The Muay Thai star has five options.' }, cfg, one), { sp: 'striking', c: 'kick' });
  assert.deepEqual(place({ t: 'Heavyweight Gold On The Line', body: 'They meet for the MMA title. The card has Muay Thai too.' }, cfg, one), { sp: 'mma', c: 'leagues' });
  assert.equal(place({ t: 'Ruotolo Wins Submission Of The Year', body: '' }, cfg, one).sp, 'bjj');
  assert.equal(place({ t: 'Taekwondo Champion Moves To MMA Gym' }, cfg, { sport: 'mma' }).sp, 'taekwondo');
  assert.deepEqual(place({ t: 'Kukkiwon Names President' }, cfg, { sport: 'taekwondo' }), { sp: 'taekwondo', c: 'taekwondo' });
  assert.equal(english({ t: 'India to host World Taekwondo Grand Prix Challenge in 2027', body: '' }), true);
  assert.equal(english({ t: 'India será sede del Grand Prix Challenge de Taekwondo en 2027', body: '' }), false);
  assert.equal(triage({ t: 'Iran: Hadi Saei’s presidency under judicial review' }, cfg), 'hold');
});
test('holds legal cases and accusations about real people', () => {
  for (const t of ['Star To Skip Event Amid Legal Case Involving His Father', 'Promoter Sued By Former Champion', 'Fighter Tests Positive Before Title Bout', 'Police Called To Gym']) assert.equal(triage({ t }, cfg), 'hold', t);
  for (const t of ['New Triangle Issued As Technique Of The Week', 'Courtney Wins By Armbar', 'Champion Pursues Third Belt']) assert.equal(triage({ t }, cfg), 'publish', t);
});
test('sources with their own filters', () => {
  const feed = s => cfg.feeds.find(f => f.source === s), v = (s, t, body = '') => triage({ t, body }, cfg, feed(s));
  assert.equal(v('combatpress', 'How Fighters Can Use AI to Write Sponsor Pitches'), 'skip');
  assert.equal(v('combatpress', 'FNC 36 Results: Breese Captures Title'), 'publish');
  assert.equal(v('guillotine', 'High School Results', 'Bound for a university'), 'skip');
  assert.equal(v('guillotine', 'Johnnies Return to the Mat', 'The NCAA Division III team'), 'publish');
  assert.equal(v('guillotine', 'Section 4 Dual Scores'), 'skip');
  assert.deepEqual(place({ t: 'Kyle Reyes Back on Podium' }, cfg, feed('judocanada')), { sp: 'wrestling', c: 'judo' });
  assert.ok(feed('bjpenn').noai && feed('themat').noai);
});
test('Cejudo is not judo, and Fury is boxing', () => {
  assert.deepEqual(place({ t: 'Cejudo, Blades win at RAF 15' }, cfg, { sport: 'wrestling' }), { sp: 'wrestling', c: 'wrestling' });
  assert.equal(place({ t: 'Henry Cejudo Returns' }, cfg, { sport: 'mma' }).sp, 'mma');
  assert.equal(place({ t: 'World Judo Masters' }, cfg, { sport: 'mma' }).sp, 'wrestling');
  assert.equal(place({ t: 'Tyson Fury vs. Anthony Joshua' }, cfg, { sport: 'mma' }).sp, 'striking');
});
