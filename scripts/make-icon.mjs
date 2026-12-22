// Packs PNG images into build/icon.ico.  Usage: node scripts/make-icon.mjs 16.png 32.png 48.png 256.png
import { readFileSync, writeFileSync } from 'node:fs';

const images = process.argv.slice(2).map((file) => readFileSync(file));
const header = Buffer.alloc(6 + images.length * 16);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(images.length, 4);
let offset = header.length;
images.forEach((png, i) => {
  const size = png.readUInt32BE(16); // width stored in the PNG header
  const entry = 6 + i * 16;
  header.writeUInt8(size >= 256 ? 0 : size, entry);
  header.writeUInt8(size >= 256 ? 0 : size, entry + 1);
  header.writeUInt16LE(1, entry + 4);
  header.writeUInt16LE(32, entry + 6);
  header.writeUInt32LE(png.length, entry + 8);
  header.writeUInt32LE(offset, entry + 12);
  offset += png.length;
});
writeFileSync(new URL('../build/icon.ico', import.meta.url), Buffer.concat([header, ...images]));
