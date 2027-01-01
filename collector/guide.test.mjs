import test from 'node:test';
import assert from 'node:assert/strict';
import { edition, build } from './guide.mjs';
test('guide: editions open on Friday, Eastern time', () => {
  assert.equal(edition(new Date('2027-01-01T15:00:00Z')), '2027-01-01');
  assert.equal(edition(new Date('2027-01-07T23:00:00Z')), '2027-01-01');
  assert.equal(edition(new Date('2027-01-08T03:00:00Z')), '2027-01-01');
  assert.equal(edition(new Date('2027-01-08T06:00:00Z')), '2027-01-08');
});
test('guide: covers the right dates, counts names, escapes text', () => {
  const E = (d, n, o) => ({ d, n, p: 'Tokyo', k: 'watch', h: 'https://a.com', sp: 'striking', ...o }), S = (u, t, s) => ({ u, t, s, d: '2026-12-31', l: 'en', sp: 'striking' });
  const g = build({ events: [E('2027-01-03', 'Ann Lee vs. Bo <Ray>'), E('2027-01-20', 'Later Show', { m: 1 }), E('2026-12-20', 'Old Show')], results: [{ n: 'Res', d: '2026-12-31', h: 'https://a.com', r: ['A beat B'] }], articles: [S('https://a.com/1', 'Ann Lee wins', 'a'), S('https://a.com/2', 'Ann Lee next', 'b')], athletes: { athletes: [], holders: [] }, sources: {} }, '2027-01-01');
  assert.equal(g.title, 'Fight guide: January 1–10');
  assert.match(g.deck, /^One event to follow in boxing, starting/);
  assert.match(g.body, /2 headlines from 2 outlets/); assert.match(g.body, /Later Show/);
  assert.ok(!g.body.includes('Old Show') && !g.body.includes('<Ray>'));
});
