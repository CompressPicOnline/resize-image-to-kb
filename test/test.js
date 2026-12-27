const assert = require('assert');
const { padJpeg } = require('../src/resize-to-kb.js');
const jpg = new Uint8Array([0xFF, 0xD8, 0xFF, 0xDA, 1, 2, 3, 0xFF, 0xD9]);
for (const gap of [0, 1, 3, 4, 5, 100, 65536, 65537, 65538, 65540, 65541, 200000]) {
  const out = padJpeg(jpg, jpg.length + gap);
  assert.strictEqual(out.length, jpg.length + gap);
  assert(out[0] === 0xFF && out[1] === 0xD8);
  let p = 2;                                    // walk the COM segments
  while (out[p] === 0xFF && out[p + 1] === 0xFE) p += 2 + (out[p + 2] << 8 | out[p + 3]);
  assert.deepStrictEqual([...out.slice(p, p + 7)], [...jpg.slice(2)]);
}
assert.strictEqual(padJpeg(jpg, 3), null);
assert.throws(() => padJpeg(new Uint8Array([1, 2]), 50));
console.log('all tests passed');
