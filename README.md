<!--
  Author: Mohsen Alyafei
  Date: 12 May 2024
  Licence: MIT
-->

<h1 align="center">pdf417barcode</h1>

<p align="center"><b>A fast, compact PDF417 barcode generator and reader in plain JavaScript.</b><br>
One file, no dependencies, and the whole codeword table in 3,600 bytes.</p>

<p align="center"><a href="https://mohsenalyafei.github.io/pdf417barcode/examples/"><b>Try it in your browser</b></a>: type some text, see the barcode, and save it as SVG.</p>

<p align="center"><img src="images/pdf417barcode.svg" alt="A PDF417 barcode made by pdf417barcode. It reads: pdf417barcode: PDF417 barcodes in plain JavaScript"></p>

**Combinatorial Number System Compression**

pdf417barcode is an implementation of the [ISO/IEC 15438](https://www.iso.org/standard/65502.html) ([PDF417](https://en.wikipedia.org/wiki/PDF417)) barcode specification, written from scratch, with no dependencies and a small footprint.  
The idea was that instead of embedding a raw lookup table of 2,787 (3 × 929) 17-module patterns (about 22 KB in memory, and about 45 KB in the source), the code uses dynamic programming (`ways()`) to count the valid 8-width compositions that add up to 17 modules in each cluster (`1484`, `1002`, and `1002` candidates).  
Each codeword is then stored only as its lexicographical rank (`placeOf()`) in 10 or 11 bits, which shrinks the whole lookup table to 3,600 bytes, kept as a Base64 string of 4,800 characters (`PACKED`).

**Complete Compaction and Unicode Support**

The code implements all three PDF417 compaction modes: `text` (all four sub-modes, with shifts and latches chosen by looking ahead), `numeric` (long division from base 1,000,000 to base 900), and `byte` (6 bytes to 5 codewords by base conversion).  
It also implements automatic mode segmentation (`auto`), and UTF-8 encoding and decoding through ECI `000026`, with lone surrogates replaced by U+FFFD.

## What You Get

You give it text, numbers, or bytes, and you get back an SVG, a canvas drawing, or a matrix of modules that you can draw any way you like.

- One file of plain JavaScript.  
  It runs in browsers, Node.js, Deno, and Web Workers.  
  It also comes as an ES module (`src/pdf417barcode.mjs`).
- About 0.05 ms to make a typical symbol.  
  The table is unpacked once, in about 11 ms, the first time you make a barcode.
- Reading a pattern back is one calculation and one lookup, with no searching.  
  A million reads take about 0.12 seconds.
- The SVG draws all the bars as a single path, so a typical symbol is about 5 KB and prints sharply at any size.
- `PDF417Barcode.table` gives you the packed table and its lookups, if you are writing your own PDF417 encoder or reader.
- MIT licence.

```js
const PDF417Barcode = require('pdf417barcode');
const svg = PDF417Barcode.toSVG('Hello, World!');
```

## Contents

1. [What PDF417 Is](#what-pdf417-is)
2. [Installing](#installing)
3. [Quick Start](#quick-start)
4. [Reference](#reference)
5. [Options](#options)
6. [Examples](#examples)
7. [How the Codeword Table Is Packed](#how-the-codeword-table-is-packed)
8. [How Much a Symbol Holds](#how-much-a-symbol-holds)
9. [Limits](#limits)
10. [Testing](#testing)
11. [References](#references)
12. [Licence](#licence)

## What PDF417 Is

PDF417 is a two-dimensional barcode, defined in ISO/IEC 15438.  
It was invented by Dr Ynjiun P. Wang at Symbol Technologies in 1991.  
The name tells you how it is built: "PDF" stands for Portable Data File, and "417" means that every codeword is drawn as 4 bars and 4 spaces, 17 modules wide.

### How It Is Built

A PDF417 symbol is a stack of 3 to 90 rows, and each row is like a short linear barcode of its own.  
Every row has a start pattern, a left row indicator, 1 to 30 data codewords, a right row indicator, and a stop pattern.  
A codeword is a number from 0 to 928, so the data is written in base 929.  
The rows take their patterns from three clusters in turn (0, 3, and 6), so a scanner can tell from any single codeword which row it belongs to.  
Each symbol also carries 2 to 512 Reed-Solomon error correction codewords, at one of nine levels, so it can still be read when part of it is torn, dirty, or badly printed.

### Where It Is Used

You have probably carried one without noticing:

- On the back of driving licences and identity cards.  
  In the United States, it is the format chosen for REAL ID licences and state identity cards.
- On airline boarding passes.
- On visas and border crossing cards.
- On postage, shipping labels, and parcels.
- In inventory and asset tracking, and on printed forms that need to carry their own data.

### How It Differs from Other Barcodes

- **It holds much more than a linear barcode.** A normal barcode, such as the one on a product, holds a few dozen characters at most.  
  One PDF417 symbol holds up to 1,850 text characters, 2,710 digits, or 1,108 bytes.
- **It can be read by a laser scanner.** QR Code and Data Matrix need a camera.  
  PDF417 is a stack of linear rows, so a laser scanner can read it by sweeping across it row by row.
- **You choose its shape.** You pick the number of rows and columns, so the same data can be a long, flat strip along the edge of a card or a square block on a page.
- **You choose how strong it is.** The error correction goes from 2 codewords up to 512.  
  A high level costs space, but lets a scratched or faded symbol still be read.
- **It is not the smallest.** For the same data, QR Code and Data Matrix usually take less room, and they are easier to read with a phone camera from any angle.  
  PDF417 is the better choice when the symbol has to be long and thin, read by a laser scanner, or fit a standard that asks for it, such as identity cards and boarding passes.

## Installing

Copy `src/pdf417barcode.js` into your project.  
That file is the whole library.  
When the package is on npm, you can also install it with:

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

### An ES module in a web page

Copy `src/pdf417barcode.mjs` instead, and import it:

```html
<script type="module">
  import PDF417Barcode from './pdf417barcode.mjs';
  // or just what you need: import { toSVG, encode } from './pdf417barcode.mjs';
  document.body.insertAdjacentHTML('beforeend', PDF417Barcode.toSVG('Hello'));
</script>
```

### Node.js with import, or a bundler (webpack, Rollup, esbuild, or Vite)

```js
import PDF417Barcode from 'pdf417barcode';
import { toSVG, encode, decodeMatrix } from 'pdf417barcode';
```

The package points `import` at the ES module and `require` at the classic file, so both work.

`src/pdf417barcode.js` and `src/pdf417barcode.mjs` hold the same code; only the few lines that wrap it differ.  
If you change one, make the same change in the other; the tests fail if the two do not match.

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

Makes a symbol.  
Returns:

| Property | What it is |
|---|---|
| `rows` | The number of rows, 3 to 90. |
| `columns` | The number of data columns, 1 to 30. |
| `errorLevel` | The error correction level used, 0 to 8. |
| `codewords` | Every codeword in reading order: the length codeword, the data, any padding, then the error correction. |
| `matrix` | One array a row, each of `width` modules: `1` is a bar, `0` a space. |
| `width` | The width of a row in modules: `17 × columns + 69`. |

`input` is a string or bytes:

- **A string.** Any Unicode text.  
  The library splits it into runs and uses the most compact of the standard's three ways for each: *text compaction* for letters, digits, and punctuation (two characters a codeword), *numeric compaction* for 13 or more digits in a row (about three digits a codeword), and *byte compaction* for anything else (six bytes in five codewords).  
  Text that is not ASCII is sent as UTF-8, with ECI 26 at the start so readers know.
- **Bytes.** An array or a `Uint8Array` of numbers from 0 to 255, sent as they are with byte compaction.

It throws an `Error` if the input is empty, an option is out of range, or the input is too long for any symbol.

### `PDF417Barcode.toSVG(input, options)`

Returns an SVG document as a string.  
`input` is anything `encode` takes, or a symbol that `encode` returned (so a symbol can be made once and drawn many times).  
The bars are drawn as one path, with `shape-rendering="crispEdges"`, so the SVG is small and sharp at any size.

### `PDF417Barcode.toCanvas(canvas, input, options)`

Draws the symbol on a canvas (an `HTMLCanvasElement` or an `OffscreenCanvas`), sizing the canvas to fit, and returns the canvas.

### `PDF417Barcode.decodeMatrix(matrix)`

Reads a clean matrix back, as `encode` made it: returns `{ text, bytes, codewords, rows, columns, errorLevel }`.  
It checks every row's start and stop patterns, its width, and its row indicators (rows, columns, and error level), and the error correction, and throws if any of them is wrong; it does not correct errors, and it does not read photographs or scans (it is meant for checking symbols you made).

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

The library's version, `'0.0.1'`.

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

A wrong value (such as `columns: 0`, `rows: 3.5`, or a `moduleWidth` of 0) throws an error.

Keep the bars dark on a light background.  
Most scanners cannot read light bars on dark.

## Examples

### Save an SVG file (Node.js)

```js
const fs = require('fs');
const PDF417Barcode = require('pdf417barcode');
fs.writeFileSync('barcode.svg', PDF417Barcode.toSVG('Shipment 4471, 12 boxes', { moduleWidth: 3 }));
```

`examples/node-svg.js` does this from the command line: `node examples/node-svg.js "Your text"`.

### Try it in a browser

[Try it online](https://mohsenalyafei.github.io/pdf417barcode/examples/), or open `examples/index.html` yourself: type some text and see the barcode, change the error correction and the columns, and save the result as SVG.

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

The standard fixes 929 patterns in each of three clusters, in an order that no formula gives.  
Most PDF417 code keeps them as long lists of numbers.  
The code keeps each one as its place in a list that it can rebuild by itself:

1. **The candidates.** There are 10,480 ways to write 17 as 8 widths of 1 to 6.  
   Taken in number order and sorted into clusters by the standard's rule (bar 1 − bar 3 + bar 5 − bar 7, modulo 9), they give 1,484 candidates in cluster 0, and 1,002 each in clusters 3 and 6.  
   These are worked out from the rule, not stored.
2. **The places.** The standard picks 929 of the candidates in each cluster and gives each one a codeword.  
   The code keeps each codeword's pattern as its place among its cluster's candidates: 11 bits in cluster 0, and 10 bits in clusters 3 and 6.
3. **The packing.** The places are written codeword by codeword (0 to 928), cluster 0 first, then 3, then 6, each place low bit first.  
   That is 28,799 bits (3,600 bytes), written as Base64.

To find a pattern's place, a small table (9 × 18 × 9 numbers, made once) says how many candidates can finish from any point, and the candidates before a pattern are added up width by width.  
The same counting run backwards gives the pattern at a place.

Because every pattern is rebuilt from the standard's rule, a mistyped entry cannot give a pattern that breaks the rule.  
You can also compare the table with another copy of the standard's in one line: `PDF417Barcode.table.pack(otherTable) === PDF417Barcode.table.PACKED`.

| | A list of numbers | pdf417barcode |
|---|---|---|
| The table in the source | about 45 KB | 4.8 KB |
| The table in memory | about 22 KB | 3.6 KB, unpacked once |
| Finding a pattern's codeword | a binary search of 2,787 numbers | one step |

The whole library is about 49 KB with its comments, unminified, and 16 KB gzipped.

## How Much a Symbol Holds

A symbol holds at most 928 codewords, error correction included.  
How many characters that is depends on what you put in, because each compaction mode packs data differently.  
Digits pack densest, about 3 to a codeword.  
Plain ASCII text packs 2 characters to a codeword.  
Anything else goes in as bytes, 6 bytes to 5 codewords, and text that is not ASCII is sent as UTF-8, so it counts by its bytes.

| Input | The most in one symbol | With error level 5 |
|---|---|---|
| Digits | 2,710 | 2,528 |
| Capital letters | 1,850 | 1,726 |
| Small letters | 1,849 | 1,725 |
| Ordinary English text (mixed case, spaces, and punctuation) | about 1,735 | about 1,619 |
| Bytes (0 to 255) | 1,108 bytes | 1,034 bytes |
| Arabic letters (2 bytes each in UTF-8) | 553 (1,106 bytes) | 516 |
| Chinese characters (3 bytes each) | 368 (1,104 bytes) | 344 |
| Emoji (4 bytes each) | 276 (1,104 bytes) | 258 |

The first column is at error level 0, which adds only 2 error correction codewords.  
That is enough to notice damage, but not to repair much of it.  
With `errorLevel: 'auto'`, a very full symbol drops to the highest level that still fits, which can be level 0.  
For a barcode that will be printed and scanned, use level 5 or more (the second column), or keep well under these numbers.

## Limits

- It makes symbols.  
  `decodeMatrix` only reads back a clean matrix that this library made, so you can check it.  
  It does not read photographs or scans, and it does not correct errors.
- Not included: Compact (truncated) PDF417, MicroPDF417, Macro PDF417 (one message split over several symbols), and ECIs other than UTF-8.
- A symbol holds at most 928 codewords, error correction included (see [How Much a Symbol Holds](#how-much-a-symbol-holds)).  
  Text that keeps switching between capitals, small letters, and punctuation takes more room.
- For printing, use a module width of at least 0.25 mm (about 3 pixels at 300 dpi), keep the quiet zone clear, and test the printed barcode with the scanners you will use.

## Testing

```sh
npm test
```

The tests (Node.js 18 or later) check:

- the codeword table: all 2,787 patterns have 8 widths of 1 to 6 that add up to 17, sit in their cluster, read back to their own codeword, and do not repeat, and the table packs back to the same text;
- text, numbers, bytes, Unicode, every compaction mode, and 400 random strings, each made into a symbol and read back exactly;
- every error correction level, the rows and columns asked for, and the automatic level near full capacity;
- the start and stop patterns and the width of every row;
- that a damaged symbol, a wrong row indicator, or a broken start or stop pattern is refused, not misread;
- that a lone surrogate is sent as U+FFFD, as `TextEncoder` does;
- the limits, wrong input and options, and the SVG output;
- that the ES module is up to date with the main file, and gives the same symbols and SVG.

## References

- [PDF417](https://en.wikipedia.org/wiki/PDF417) on Wikipedia
- [ISO/IEC 15438:2015](https://www.iso.org/standard/65502.html), the PDF417 specification, from ISO

## Licence

MIT.  
Copyright (c) 2024 Mohsen Alyafei.  
See [LICENSE](LICENSE).

PDF417 is defined in ISO/IEC 15438, and the codeword patterns are the standard's.
