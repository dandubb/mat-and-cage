import test from 'node:test';
import assert from 'node:assert/strict';
import { check, render } from './feature.mjs';
const f = { id: 'a-b', title: 'T', deck: 'D', date: '2027-01-07', sport: 'mma', body: ['Hi <b>', '## Part', '- one', '- two', 'End'], sources: [['A', 'https://a.com'], ['B', 'https://b.com']] };
test('feature: needs a clean id and two linked sources', () => {
  assert.deepEqual(check(f), []);
  assert.equal(check({ ...f, id: '../x', sources: [['A', 'https://a.com']] }).length, 2);
});
test('feature: formats and escapes', () => {
  const h = render(f);
  assert.match(h, /<h2>Part<\/h2>\n<ul><li>one<\/li><li>two<\/li><\/ul>\n<p>End/); assert.ok(!h.includes('<b>'));
});
