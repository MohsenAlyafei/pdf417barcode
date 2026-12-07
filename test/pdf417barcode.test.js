/*
 * Author: Mohsen Alyafei
 * Date: 12 May 2024
 * Licence: MIT
 */
// Tests for pdf417barcode. Run: npm test (or node --test test/pdf417barcode.test.js)
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const B = require('../src/pdf417barcode.js');

const roundTrip = (input, o) => {
  const s = B.encode(input, o);
  const r = B.decodeMatrix(s.matrix);
  return { s, r };
};

test('the codeword table: every pattern, both ways', () => {
  const T = B.table, table = { 0: [], 3: [], 6: [] };
  for (const cl of [0, 3, 6]) {
    const seen = new Set();
    for (let cw = 0; cw < 929; cw++) {
      const w = T.widths(cw, cl);
      assert.strictEqual(w.length, 8);
      assert.strictEqual(w.reduce((a, b) => a + b, 0), 17);
      assert.ok(w.every(x => x >= 1 && x <= 6));
      assert.strictEqual(T.clusterOf(w), cl);
      assert.deepStrictEqual(T.read(w), { codeword: cw, cluster: cl });
      seen.add(w.join(''));
      table[cl].push(w.join(''));
    }
    assert.strictEqual(seen.size, 929);
  }
  assert.strictEqual(T.pack(table), T.PACKED);
  assert.strictEqual(T.widths(0, 0).join(''), '31111136');
  assert.strictEqual(T.read([1, 1, 1, 1, 1, 1, 1, 1]), null);
  assert.strictEqual(T.read([2.5, 1, 1, 1, 1, 1, 3, 6.5]), null);
});

test('text, numbers, and bytes come back as they went in', () => {
  const samples = [
    'A', 'a', '0', ' ', 'Hello, World!', 'PDF417', 'pdf417barcode 0.0.1',
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789',
    '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~', 'Tab\there, CR\rLF\nend',
    '12345678901234', '0000000000000000000000000000000000000000000000000000001',
    'Invoice 2026-118: QAR 1,250.00 due 31/12/2026',
    'Café, naïve, Zürich', 'عقد إيجار طائرة ٢٠٢٦', 'Emoji 😀 and 汉字',
    'mixed: abc DEF 123 !? ~ end', 'x'.repeat(1000),
  ];
  for (const t of samples) {
    const { s, r } = roundTrip(t);
    assert.strictEqual(r.text, t, JSON.stringify(t));
    assert.strictEqual(r.rows, s.rows);
    assert.strictEqual(r.columns, s.columns);
    assert.strictEqual(r.errorLevel, s.errorLevel);
  }
});

test('random text, many times', () => {
  let seed = 7;
  const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const pools = ['ABCDEFGHIJ abc', '0123456789', ' !"#$%&()*+,-./:;<=>?@[]^_{|}~', 'aZ9 \t\r\n', 'é€ب😀'];
  for (let i = 0; i < 400; i++) {
    let t = '';
    const len = 1 + rnd(120);
    for (let j = 0; j < len; j++) { const p = pools[rnd(pools.length)]; const chars = Array.from(p); t += chars[rnd(chars.length)]; }
    assert.strictEqual(roundTrip(t).r.text, t, JSON.stringify(t));
  }
});

test('bytes in, bytes out', () => {
  for (const n of [1, 5, 6, 7, 12, 13, 100, 256]) {
    const b = new Uint8Array(n).map((_, i) => (i * 37 + 11) & 255);
    assert.deepStrictEqual(roundTrip(b).r.bytes, Array.from(b));
  }
});

test('modes asked for', () => {
  assert.strictEqual(roundTrip('ABC abc 123', { mode: 'text' }).r.text, 'ABC abc 123');
  assert.strictEqual(roundTrip('98765432109876543210', { mode: 'numeric' }).r.text, '98765432109876543210');
  assert.strictEqual(roundTrip('Bytes ü', { mode: 'byte' }).r.text, 'Bytes ü');
  assert.throws(() => B.encode('12a', { mode: 'numeric' }), /digits only/);
  assert.throws(() => B.encode('ü', { mode: 'text' }), /printable ASCII/);
});

test('every error correction level, and shapes asked for', () => {
  for (let level = 0; level <= 8; level++) {
    const { s, r } = roundTrip('Level ' + level, { errorLevel: level });
    assert.strictEqual(s.errorLevel, level);
    assert.strictEqual(r.errorLevel, level);
    assert.strictEqual(s.codewords.length - s.codewords[0], 2 << level);
  }
  const s = B.encode('Six columns, please', { columns: 6 });
  assert.strictEqual(s.columns, 6);
  assert.strictEqual(B.encode('Ten rows', { rows: 10 }).rows, 10);
  const wide = B.encode('A wide symbol of some length', { aspectRatio: 8 });
  const tall = B.encode('A wide symbol of some length', { aspectRatio: 1 });
  assert.ok(wide.columns > tall.columns);
});

test('the shape of a symbol', () => {
  const s = B.encode('Shape');
  assert.ok(s.rows >= 3 && s.rows <= 90 && s.columns >= 1 && s.columns <= 30);
  assert.strictEqual(s.width, 17 * s.columns + 69);
  s.matrix.forEach(row => {
    assert.strictEqual(row.length, s.width);
    assert.deepStrictEqual(row.slice(0, 17), [1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0]);
    assert.deepStrictEqual(row.slice(-18), [1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1]);
  });
  assert.strictEqual(s.codewords.length, s.rows * s.columns);
});

test('a damaged symbol is not read as something else', () => {
  const s = B.encode('Do not misread me, please', { errorLevel: 2, columns: 3 });
  const m = s.matrix.map(r => r.slice());
  // Swap two data codewords of the second row: every pattern is still valid, the check fails.
  const a = m[1].slice(51, 68), b = m[1].slice(68, 85);
  assert.notStrictEqual(a.join(), b.join());
  m[1].splice(51, 17, ...b); m[1].splice(68, 17, ...a);
  assert.throws(() => B.decodeMatrix(m), /error correction/);
  const m2 = s.matrix.map(r => r.slice()); m2[1][40] ^= 1;
  assert.throws(() => B.decodeMatrix(m2));
});

test('limits and wrong input', () => {
  assert.throws(() => B.encode(''), /nothing/);
  assert.throws(() => B.encode('x', { errorLevel: 9 }), /errorLevel/);
  assert.throws(() => B.encode([300]), /0 to 255/);
  assert.throws(() => B.encode('x'.repeat(3000)), /too much/);
  assert.throws(() => B.encode('x', { columns: 31 }), /columns is/);
  assert.throws(() => B.encode('x'.repeat(400), { columns: 1 }), /no symbol/);
  const big = B.encode('1'.repeat(1800), { errorLevel: 2 });
  assert.ok(big.rows * big.columns <= 928);
});

test('SVG output', () => {
  const svg = B.toSVG('SVG test', { moduleWidth: 3, rowHeight: 4, quietZone: 2, color: '#123456', background: 'white', title: 'A "test" & more' });
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg, /fill="#123456"/);
  assert.match(svg, /<title>A &quot;test&quot; &amp; more<\/title>/);
  const s = B.encode('SVG test', { rowHeight: 4 });
  const w = (s.width + 4) * 3, h = s.rows * 12 + 12;
  assert.ok(svg.includes(`width="${w}" height="${h}"`));
  assert.ok(!B.toSVG('No background', { background: null }).includes('<rect'));
});

test('options are checked, not passed over', () => {
  for (const [o, m] of [[{ columns: 0 }, /columns/], [{ columns: 2.5 }, /columns/], [{ rows: 0 }, /rows/], [{ rows: 3.5 }, /rows/],
    [{ rows: 91 }, /rows/], [{ aspectRatio: -1 }, /aspectRatio/], [{ aspectRatio: 0 }, /aspectRatio/], [{ rowHeight: 0 }, /rowHeight/]]) {
    assert.throws(() => B.encode('Hello', o), m, JSON.stringify(o));
  }
  for (const [o, m] of [[{ moduleWidth: 0 }, /moduleWidth/], [{ moduleWidth: -2 }, /moduleWidth/], [{ quietZone: -1 }, /quietZone/], [{ rowHeight: NaN }, /rowHeight/]]) {
    assert.throws(() => B.toSVG('Hello', o), m, JSON.stringify(o));
  }
  assert.ok(B.toSVG('Hello', { quietZone: 0 }).startsWith('<svg'));
});

test('lone surrogates are sent as U+FFFD, as TextEncoder does', () => {
  const { s, r } = roundTrip('a\uD800b\uDC00c');
  assert.strictEqual(r.text, 'a\uFFFDb\uFFFDc');
  assert.deepStrictEqual(r.bytes.slice(-9), [...new TextEncoder().encode('a\uD800b\uDC00c')].slice(-9));
  assert.ok(s.codewords.length > 0);
});

test('the reader checks start, stop, and the row indicators', () => {
  const s = B.encode('Hello world, row indicators');
  const bars = w => w.flatMap((n, e) => Array(n).fill(e % 2 ? 0 : 1));
  const bad = (f) => { const m = s.matrix.map(r => r.slice()); f(m); return () => B.decodeMatrix(m); };
  // Left indicator of row 1 swapped for another codeword of the same cluster.
  const runsOf = b => { const w = []; let n = 1; for (let i = 1; i <= b.length; i++) { if (b[i] === b[i - 1]) n++; else { w.push(n); n = 1; } } return w; };
  const left = B.table.read(runsOf(s.matrix[0].slice(17, 34))).codeword;
  assert.throws(bad(m => m[0].splice(17, 17, ...bars(B.table.widths((left + 1) % 929, 0)))), /row indicators/);
  // Right indicator of the last row changed.
  const y = s.rows - 1, at = s.width - 18 - 17;
  assert.throws(bad(m => m[y].splice(at, 17, ...bars(B.table.widths(7, (y % 3) * 3)))), /row indicators/);
  assert.throws(bad(m => { m[1][0] = 0; }), /start or stop/);
  assert.throws(bad(m => { m[2][m[2].length - 1] = 0; }), /start or stop/);
  assert.throws(bad(m => { m[1].push(0); }), /as wide/);
  assert.throws(() => B.decodeMatrix(s.matrix.slice(0, 2)), /3 to 90 rows/);
  assert.throws(bad(m => { m.pop(); }), /row indicators|length codeword|error correction/);
});

test('automatic error level: the most that fits when the recommended level does not', () => {
  for (const len of [1500, 1700, 1740, 1800, 1830]) {
    const { s, r } = roundTrip('A'.repeat(len));
    assert.strictEqual(r.text, 'A'.repeat(len));
    assert.ok(s.rows * s.columns <= 928);
    if (s.errorLevel < 5) assert.throws(() => B.encode('A'.repeat(len), { errorLevel: s.errorLevel + 1 }), /too much/, 'level ' + s.errorLevel + ' is the most that fits');
  }
  assert.strictEqual(B.encode('A'.repeat(1500)).errorLevel, 5);
  assert.strictEqual(B.encode('A'.repeat(1830)).errorLevel, 2);
  assert.throws(() => B.encode('A'.repeat(1860)), /too much/);
});
