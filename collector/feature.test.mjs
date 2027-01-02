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
import { email, paste } from './newsletter.mjs';
test('newsletter: escapes text, refuses bad links, lists the next ten days', () => {
  const i = { date: '2027-01-01', subject: 'S', preview: 'P', intro: '<i>', stories: [{ tag: 'MMA', title: 'T', text: 'x', url: 'https://a.com', source: 'A' }], hits: [] };
  const h = email(i, [{ d: '2027-01-03', n: 'Near' , sp: 'mma' }, { d: '2027-02-03', n: 'Far', sp: 'mma' }]);
  assert.ok(h.includes('Near') && !h.includes('Far') && !h.includes('<i>'));
  const q = paste(i, [{ d: '2027-01-03', n: 'Near', sp: 'mma' }]);
  assert.ok(q.includes('Near') && q.includes('<h3>T</h3>') && !q.includes('<i>') && !/style="[^"]*">/.test(q));
  assert.throws(() => paste({ ...i, hits: [{ text: 'x', url: 'javascript:1', source: 'A' }] }, []));
  assert.throws(() => email({ ...i, hits: [{ text: 'x', url: 'javascript:1', source: 'A' }] }, []));
});
