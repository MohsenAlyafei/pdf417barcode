/*
 * Author: Mohsen Alyafei
 * Date: 12 May 2024
 * Licence: MIT
 */
// Writes a PDF417 barcode to barcode.svg. Run from this folder: node node-svg.js "Your text"
'use strict';
const fs = require('fs');
const PDF417Barcode = require('../src/pdf417barcode.js');

const text = process.argv[2] || 'Hello from pdf417barcode';
const symbol = PDF417Barcode.encode(text, { errorLevel: 'auto' });
fs.writeFileSync('barcode.svg', PDF417Barcode.toSVG(symbol, { moduleWidth: 3, title: text }));
console.log(`barcode.svg: ${symbol.rows} rows, ${symbol.columns} columns, error correction level ${symbol.errorLevel}`);

// Read it back, as a check.
console.log('Reads back as:', PDF417Barcode.decodeMatrix(symbol.matrix).text);
