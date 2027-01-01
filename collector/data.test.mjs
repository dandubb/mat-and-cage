import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const load = f => JSON.parse(readFileSync(new URL(`../site/data/${f}.json`, import.meta.url)));
const day = d => /^\d{4}-\d\d-\d\d$/.test(d) && new Date(d).toISOString().startsWith(d), web = u => assert.match(u, /^https?:\/\//);
test('events: real dates, in order, valid type and link', () => {
  const E = load('events');
  E.forEach((e, i) => { assert.ok(day(e.d), e.n); assert.ok(!e.e || (day(e.e) && e.e >= e.d), e.n); assert.ok(['enter', 'watch'].includes(e.k), e.n); web(e.h); assert.ok(!i || E[i - 1].d <= e.d, e.n + ' is out of order'); });
});
test('athletes: unique ids, sensible records', () => {
  const { athletes: A } = load('athletes');
  assert.equal(new Set(A.map(a => a.id)).size, A.length);
  for (const a of A) { assert.match(a.id, /^[a-z-]+$/); assert.ok(a.w > 0 && a.sub <= a.w && a.l >= 0 && a.dr >= 0, a.n); web(a.h); }
});
test('stories: known sport, source and link', () => {
  const { sources } = load('site');
  for (const a of load('articles')) { assert.ok(['mma', 'bjj', 'striking', 'wrestling', 'taekwondo'].includes(a.sp), a.t); assert.ok(sources[a.s], a.t); web(a.u); }
});
