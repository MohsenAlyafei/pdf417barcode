/*
 * Author: Mohsen Alyafei
 * Date: 12 May 2024
 * Licence: MIT
 */
// The ES module version: it is up to date with the main file, and gives the same results.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import PDF417Barcode, { encode, toSVG, toCanvas, decodeMatrix, table, version } from '../src/pdf417barcode.mjs';

const require = createRequire(import.meta.url);
const common = require('../src/pdf417barcode.js');

// The two files hold the same code; only the wrapper differs (the classic file's UMD
// wrapper, the module's function call and exports). Anything else that differs fails here.
function inside(text, open, close) {
  const start = text.indexOf(open), end = text.lastIndexOf(close);
  assert.ok(start >= 0 && end > start, 'the wrapper was not found');
  return { head: text.slice(0, start), body: text.slice(start + open.length, end) };
}

test('the ES module holds the same code as the main file', () => {
  const classic = inside(readFileSync(new URL('../src/pdf417barcode.js', import.meta.url), 'utf8'),
    "})(typeof self !== 'undefined' ? self : this, function () {\n", '\n});\n');
  const module = inside(readFileSync(new URL('../src/pdf417barcode.mjs', import.meta.url), 'utf8'),
    'const PDF417Barcode = (function () {\n', '\n})();\n');
  assert.equal(module.body, classic.body, 'the code differs between src/pdf417barcode.js and src/pdf417barcode.mjs');
  assert.ok(module.head.startsWith(classic.head.slice(0, classic.head.indexOf('(function (root, factory)'))), 'the header comments differ');
});

test('the default export and the named exports', () => {
  assert.equal(typeof PDF417Barcode.encode, 'function');
  assert.equal(encode, PDF417Barcode.encode);
  assert.equal(toSVG, PDF417Barcode.toSVG);
  assert.equal(toCanvas, PDF417Barcode.toCanvas);
  assert.equal(decodeMatrix, PDF417Barcode.decodeMatrix);
  assert.equal(table, PDF417Barcode.table);
  assert.equal(version, common.version);
});

test('the same symbols and the same SVG as the main file', () => {
  for (const input of ['Hello, World!', '1234567890123456789012345', 'مرحبا 🌍', new Uint8Array([0, 1, 254, 255])]) {
    const a = encode(input), b = common.encode(input);
    assert.deepEqual(a.codewords, b.codewords);
    assert.deepEqual(a.matrix, b.matrix);
    assert.equal(toSVG(input), common.toSVG(input));
  }
  assert.equal(decodeMatrix(encode('Read me back').matrix).text, 'Read me back');
});

test('the package entry points', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(pkg.exports['.'].import, './src/pdf417barcode.mjs');
  assert.equal(pkg.exports['.'].require, './src/pdf417barcode.js');
  assert.ok(pkg.files.includes('src/pdf417barcode.mjs'));
});
