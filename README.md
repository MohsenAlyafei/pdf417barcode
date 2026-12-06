# pdf417barcode

<p align="center"><img src="images/pdf417barcode.svg" alt="A PDF417 barcode made by pdf417barcode. It reads: pdf417barcode: PDF417 barcodes in plain JavaScript"></p>

<p align="center"><img src="images/pdf417barcode.svg" alt="A PDF417 barcode that reads &quot;pdf417barcode&quot;, beside the name and the line &quot;PDF417 barcodes in plain JavaScript&quot;" width="640"></p>

PDF417 barcodes in plain JavaScript. Give it text, numbers, or bytes, and get an SVG, a canvas drawing, or a matrix of modules to draw any way you like.

- **One file, no dependencies.** Runs in browsers, Node.js, Deno, and Web Workers.
- **Small.** The whole codeword table of the standard (2,787 bar patterns) is packed into 3,600 bytes; the library is about 32 KB, with its description, and unminified.
- **Fast.** Making a symbol takes about 0.05 ms; reading a pattern takes a fraction of a microsecond.
- **Any text.** Letters, digits, punctuation, Arabic, Chinese, emoji: text that is not ASCII is sent as UTF-8 and marked so (ECI 26), so readers show it correctly.
- **Checked.** Every symbol made in the tests is read back by the library's own reader and its error correction checked.

```js
const PDF417Barcode = require('pdf417barcode');
const svg = PDF417Barcode.toSVG('Hello, World!');
```

## Contents

1. [Why pdf417barcode](#why-pdf417barcode)
2. [What PDF417 Is](#what-pdf417-is)
3. [Installing](#installing)
4. [Quick Start](#quick-start)
5. [Reference](#reference)
6. [Options](#options)
7. [Examples](#examples)
8. [How the Codeword Table Is Packed](#how-the-codeword-table-is-packed)
9. [Limits](#limits)
10. [Testing](#testing)
11. [Licence](#licence)

## Why pdf417barcode

Every PDF417 program needs the standard's codeword table: 2,787 bar patterns, 929 for each of three clusters, in an order no formula gives. The usual way is to copy the table into the code as long lists of numbers, and to search those lists when reading. pdf417barcode takes a different approach, and it brings several advantages.

### A table about six times smaller

Instead of storing 2,787 patterns, pdf417barcode stores where each pattern sits in a list it can rebuild by itself from the standard's own rule (see [How the Codeword Table Is Packed](#how-the-codeword-table-is-packed)). A pattern then needs only 10 or 11 bits instead of a whole number.

| | Lists of numbers (the usual way) | pdf417barcode |
|---|---|---|
| The table in the source | about 45 KB | 4.8 KB |
| The table in memory | about 22 KB | 3.6 KB, unpacked once |
| The whole library | — | 32 KB with its description; 13 KB gzipped |

This matters most on the web: the table travels with every page that makes a barcode, so a smaller table means a faster page.

### Reading a pattern in one step

With a list of numbers, finding which codeword a pattern stands for means searching the list (a binary search through 2,787 numbers). pdf417barcode works out a pattern's place directly from its widths by counting, then looks the codeword up: one calculation and one lookup, with no searching. A million reads take about 0.12 seconds.

### A table that checks itself

A table copied as numbers can hide a mistyped entry that nobody notices until a barcode fails to scan. In pdf417barcode, every pattern is rebuilt from the standard's rule, so a wrong entry cannot produce a pattern that breaks the rule. The tests also check all 2,787 patterns both ways and confirm the table packs back to exactly the same text. Anyone can check the table against another copy of the standard's in one line: `PDF417Barcode.table.pack(otherTable) === PDF417Barcode.table.PACKED`.

### More advantages

1. **One file, no dependencies.** Nothing to install or keep up to date; copy `src/pdf417barcode.js` and use it, in browsers, Node.js, Deno, or Web Workers.
2. **Fast.** About 0.05 ms to make a typical symbol; the table is unpacked once, in about 11 ms, the first time a barcode is made.
3. **Compact output.** The SVG draws all the bars as a single path with sharp edges, so files are small and print crisply at any size; a typical symbol is about 5 KB of SVG.
4. **Any language.** Text that is not ASCII (Arabic, Chinese, emoji) is sent as UTF-8 and marked with ECI 26, so readers show it as typed, not as garbled letters.
5. **The most compact encoding, chosen by itself.** The input is split into runs of text, digits, and bytes, each encoded in the standard's most compact way for it.
6. **Thoroughly tested.** Thousands of symbols, damaged ones included, were drawn as pictures and scanned, and read back exactly (see [Testing](#testing)).
7. **The table on its own.** `PDF417Barcode.table` gives the packed table and its lookups to anyone writing their own PDF417 encoder or reader.
8. **MIT licence, own code.** Free to use in any project, commercial ones included.

## What PDF417 Is

PDF417 is the stacked two-dimensional barcode of ISO/IEC 15438. It is used on boarding passes, driving licences and identity cards, shipping labels, and many printed forms. A symbol is built from rows; each row holds a start pattern, a left row indicator, 1 to 30 data codewords, a right row indicator, and a stop pattern. Each codeword (a number from 0 to 928) is drawn as 4 bars and 4 spaces, 17 modules wide. A symbol has 3 to 90 rows, and carries Reed–Solomon error correction at one of nine levels (0 to 8), so it can still be read when part of it is damaged.

## Installing

Copy `src/pdf417barcode.js` into your project; it is the whole library. Once the package is published to npm, it can also be installed with:

```sh
npm install pdf417barcode
```

### Node.js

```js
const PDF417Barcode = require('./pdf417barcode.js');   // copied into your project
// or, installed with npm: const PDF417Barcode = require('pdf417barcode');
```

### A web page

```html
<script src="pdf417barcode.js"></script>
<script>
  document.body.insertAdjacentHTML('beforeend', PDF417Barcode.toSVG('Hello'));
</script>
```

### A Web Worker

```js
importScripts('pdf417barcode.js');   // sets self.PDF417Barcode
```

### A bundler (webpack, Rollup, esbuild, or Vite)

```js
import PDF417Barcode from 'pdf417barcode';
```

## Quick Start

```js
const PDF417Barcode = require('pdf417barcode');

// An SVG document, ready to save or put in a page.
const svg = PDF417Barcode.toSVG('Invoice 2026-118, QAR 1,250.00', { moduleWidth: 3 });

// On a canvas, in a browser.
PDF417Barcode.toCanvas(document.querySelector('canvas'), 'Boarding pass QR 1', { moduleWidth: 2 });

// The symbol itself: its size, its codewords, and a matrix of modules (1 is a bar).
const symbol = PDF417Barcode.encode('Hello, World!', { errorLevel: 4 });
console.log(symbol.rows, symbol.columns, symbol.errorLevel);
console.log(symbol.matrix[0].join(''));

// Read a clean matrix back.
console.log(PDF417Barcode.decodeMatrix(symbol.matrix).text);   // 'Hello, World!'
```

## Reference

### `PDF417Barcode.encode(input, options)`

Makes a symbol. Returns:

| Property | What it is |
|---|---|
| `rows` | The number of rows, 3 to 90. |
| `columns` | The number of data columns, 1 to 30. |
| `errorLevel` | The error correction level used, 0 to 8. |
| `codewords` | Every codeword in reading order: the length codeword, the data, any padding, then the error correction. |
| `matrix` | One array a row, each of `width` modules: `1` is a bar, `0` a space. |
| `width` | The width of a row in modules: `17 × columns + 69`. |

`input` is a string or bytes:

- **A string.** Any Unicode text. The library splits it into runs and uses the most compact of the standard's three ways for each: *text compaction* for letters, digits, and punctuation (two characters a codeword), *numeric compaction* for 13 or more digits in a row (about three digits a codeword), and *byte compaction* for anything else (six bytes in five codewords). Text that is not ASCII is sent as UTF-8, with ECI 26 at the start so readers know.
- **Bytes.** An array or a `Uint8Array` of numbers from 0 to 255, sent as they are with byte compaction.

Throws an `Error` if the input is empty, if an option is out of range, or if the input is too long for any symbol.

### `PDF417Barcode.toSVG(input, options)`

Returns an SVG document as a string. `input` is anything `encode` takes, or a symbol that `encode` returned (so a symbol can be made once and drawn many times). The bars are drawn as one path, with `shape-rendering="crispEdges"`, so the SVG is small and sharp at any size.

### `PDF417Barcode.toCanvas(canvas, input, options)`

Draws the symbol on a canvas (an `HTMLCanvasElement` or an `OffscreenCanvas`), sizing the canvas to fit, and returns the canvas.

### `PDF417Barcode.decodeMatrix(matrix)`

Reads a clean matrix back, as `encode` made it: returns `{ text, bytes, codewords, rows, columns, errorLevel }`. It checks every row's start and stop patterns, its width, and its row indicators (rows, columns, and error level), and the error correction, and throws if any of them is wrong; it does not correct errors, and it does not read photographs or scans (it is meant for checking symbols you made).

### `PDF417Barcode.table`

The codeword table, for anyone writing their own encoder or reader:

| Function | What it does |
|---|---|
| `table.widths(codeword, cluster)` | A codeword's pattern as 8 widths in modules, bar first: `widths(0, 0)` is `[3, 1, 1, 1, 1, 1, 3, 6]`. `codeword` is 0 to 928; `cluster` is 0, 3, or 6. |
| `table.modules(codeword, cluster)` | The same pattern as 17 bits, bit 16 the first module, 1 a bar. |
| `table.read(widths)` | The codeword 8 whole-module widths stand for, and their cluster: `{ codeword, cluster }`, or `null` if they are not one of the standard's patterns. |
| `table.clusterOf(widths)` | The cluster of 8 widths: (bar 1 − bar 3 + bar 5 − bar 7) modulo 9. |
| `table.placeOf(widths)` | The place of 8 widths among their cluster's candidates, or −1. |
| `table.pack(table)` | Packs a readable table (`{ 0: [...], 3: [...], 6: [...] }`, 929 eight-digit width strings each, such as `'31111136'`) into the packed form. |
| `table.PACKED` | The packed table: 4,800 characters of base64. |

### `PDF417Barcode.version`

The library's version, `'1.0.0'`.

## Options

| Option | Default | What it does |
|---|---|---|
| `errorLevel` | `'auto'` | Error correction level, 0 to 8. Each level up doubles the error correction codewords (2 at level 0, 512 at level 8). `'auto'` uses the standard's recommendation for the amount of data: level 2 up to 40 data codewords, 3 up to 160, 4 up to 320, and 5 up to 863; above that, the highest level that still fits in 928 codewords. |
| `columns` | automatic | Data columns, 1 to 30. |
| `rows` | automatic | Rows, 3 to 90. |
| `aspectRatio` | `3` | The width to height the symbol should be closest to, if `columns` and `rows` are not given. |
| `mode` | `'auto'` | `'text'` (printable ASCII, tab, CR, and LF only), `'numeric'` (digits only), or `'byte'`, to use one compaction for the whole input. |
| `moduleWidth` | `2` | Drawing only: the width of a module in pixels (or SVG units). |
| `rowHeight` | `3` | The height of a row in modules. The standard asks for at least 3. Also used when choosing the shape, so if you make a symbol with `encode` and draw it later, give the same `rowHeight` to both. |
| `quietZone` | `2` | Drawing only: the light margin round the symbol, in modules. |
| `color` | `'#000'` | Drawing only: the colour of the bars. |
| `background` | `'#fff'` | Drawing only: the background colour; `null` for none (transparent). |
| `title` | none | SVG only: a title for screen readers. |

An option given with a wrong value (such as `columns: 0`, `rows: 3.5`, or a `moduleWidth` of 0 or less) is refused with an error, not passed over.

Keep the bars dark on a light background: most readers cannot read light bars on a dark background.

## Examples

### Save an SVG file (Node.js)

```js
const fs = require('fs');
const PDF417Barcode = require('pdf417barcode');
fs.writeFileSync('barcode.svg', PDF417Barcode.toSVG('Shipment 4471, 12 boxes', { moduleWidth: 3 }));
```

`examples/node-svg.js` does this from the command line: `node examples/node-svg.js "Your text"`.

### Try it in a browser

Open `examples/index.html`: type some text and see the barcode, change the error correction and the columns, and save the result as SVG.

### Draw it your own way

```js
const s = PDF417Barcode.encode('Draw me');
const x = 2, h = 6;   // module width and row height in pixels
s.matrix.forEach((row, y) => row.forEach((bar, i) => { if (bar) ctx.fillRect(i * x, y * h, x, h); }));
```

### Bytes

```js
const bytes = new Uint8Array([0x50, 0x44, 0x46, 0x34, 0x31, 0x37, 0x00, 0xff]);
const svg = PDF417Barcode.toSVG(bytes);
```

### Use the codeword table alone

```js
const { table } = PDF417Barcode;
table.widths(0, 0);                    // [3, 1, 1, 1, 1, 1, 3, 6]
table.read([3, 1, 1, 1, 1, 1, 3, 6]);  // { codeword: 0, cluster: 0 }
```

## How the Codeword Table Is Packed

The standard fixes 929 patterns in each of three clusters. The usual way is to store them as long lists of numbers (two lists of 2,787 numbers). This library keeps them as places in lists it can make itself:

1. **The candidates.** Every way to write 17 as 8 widths of 1 to 6 (10,480 ways), in number order, sorted into clusters by the standard's rule (bar 1 − bar 3 + bar 5 − bar 7, modulo 9). That gives 1,484 candidates in cluster 0, and 1,002 each in clusters 3 and 6. They are made from the rule, not stored.
2. **The places.** The standard chooses 929 candidates in each cluster and gives each a codeword. Each codeword's pattern is kept as its place among its cluster's candidates: 11 bits in cluster 0, and 10 bits in clusters 3 and 6.
3. **The packing.** The places are written codeword by codeword (0 to 928), cluster 0 first, then 3, then 6, each place low bit first, into 28,799 bits (3,600 bytes), written as base64.

A pattern's place is worked out by counting: a small table (9 × 18 × 9 numbers, made once) says how many candidates finish from any point, so the candidates before a pattern are added up width by width. Run backwards, the same counting gives the pattern at a place. Reading a pattern is therefore one calculation and one lookup, with no searching.

| | A list of numbers (the usual way) | pdf417barcode |
|---|---|---|
| In the source | about 45 KB | 4.8 KB |
| In memory | about 22 KB | 3.6 KB packed, unpacked once |
| Finding a pattern's codeword | a binary search of 2,787 numbers | one step |

## Limits

- **Making only, and reading clean symbols.** `decodeMatrix` reads a matrix this library made, to check it. Reading photographs and scans (finding the symbol, measuring the bars, correcting errors) is not included.
- **Not included:** Compact (truncated) PDF417, MicroPDF417, Macro PDF417 (one message split over several symbols), and ECIs other than UTF-8.
- **Capacity.** At most 928 codewords in a symbol, the error correction included: at error correction level 0, up to 1,850 capital letters, 2,710 digits, or 1,108 bytes; text that switches often between capitals, small letters, and punctuation takes more room.
- **Printing.** Print at a module width of at least 0.25 mm (about 3 pixels at 300 dpi), keep the quiet zone clear, and test the printed result with the readers you will use.

## Testing

```sh
npm test
```

The tests (Node.js 18 or later) check:

- the codeword table: all 2,787 patterns have 8 widths of 1 to 6 adding up to 17, lie in their cluster, read back to their own codeword, and do not repeat, and the table packs back to the same text;
- text, numbers, bytes, Unicode, every compaction, and 400 random strings, each made into a symbol and read back exactly;
- every error correction level, the rows and columns asked for, and the automatic level near full capacity;
- the start and stop patterns and the size of every row;
- that a damaged symbol is refused, not misread;
- that a symbol with a wrong row indicator, or a damaged start or stop pattern, is refused;
- that text with a lone surrogate is sent as U+FFFD, as `TextEncoder` does;
- the limits, wrong input and options, and the SVG output.

The error correction's generator polynomials, worked out by the library, were checked against the standard's coefficient tables for all nine levels, and the text compaction's tables against the standard's.

Before release, 2,012 symbols made by this library (every error correction level, 1 to 30 columns, each compaction, bytes, Unicode text, a nearly full symbol, and 2,000 random inputs) were drawn as pictures and scanned: all 2,012 read back exactly. A further 300 symbols, each with a block of bars blotted out, were also all read correctly, through their error correction.

The library was also fuzzed: over 100,000 random inputs (text in every script, emoji, control characters, lone surrogates, and bytes, with random options) each made into a symbol and read back exactly, and over 26,000 symbols damaged in ten ways (flipped modules, rows swapped, dropped, repeated, or shifted, a column cut out, codewords swapped, and more): every damaged symbol was refused, none misread.

## Licence

MIT. Copyright (c) 2026 Mohsen Alyafei. See [LICENSE](LICENSE).

PDF417 is defined by ISO/IEC 15438. Its codeword patterns are the standard's; the packing of the table, the counting that reads it, and all the code are this library's own.
