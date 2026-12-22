#!/usr/bin/env node
/**
 * Tải dữ liệu nét chữ KanjiVG (https://kanjivg.tagaini.net, giấy phép CC BY-SA 3.0) cho mọi chữ Hán trong
 * src/data/<cấp>/kanji.txt rồi chuyển thành JSON gọn:
 *   public/kanjivg/<mã hex>.json   nét viết của từng chữ (tải khi mở trang chi tiết chữ)
 *   src/data/kanji-parts.json      số nét và các thành phần của mọi chữ (gói vào web, dùng cho bài ghép thành phần)
 *
 * Chạy: node scripts/kanjivg.mjs      (file SVG tải về được giữ ở node_modules/.cache/kanjivg để chạy lại không phải tải lại)
 */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cacheDir = join(root, 'node_modules/.cache/kanjivg');
const outDir = join(root, 'public/kanjivg');
const partsFile = join(root, 'src/data/kanji-parts.json');
const SOURCE = 'https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji';

/** Mọi chữ Hán của các cấp, theo thứ tự xuất hiện. */
async function allKanji() {
  const chars = new Set();
  const dataDir = join(root, 'src/data');
  for (const level of await readdir(dataDir)) {
    const file = join(dataDir, level, 'kanji.txt');
    if (!existsSync(file)) continue;
    for (const line of (await readFile(file, 'utf8')).split('\n')) {
      const m = line.match(/^\d+\|([^|]+)\|/);
      if (m) chars.add(m[1].trim());
    }
  }
  return [...chars];
}

const hexOf = (ch) => ch.codePointAt(0).toString(16).padStart(5, '0');

async function fetchSvg(ch) {
  const file = join(cacheDir, `${hexOf(ch)}.svg`);
  if (existsSync(file)) return readFile(file, 'utf8');
  const res = await fetch(`${SOURCE}/${hexOf(ch)}.svg`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`${ch}: HTTP ${res.status}`);
  const text = await res.text();
  await writeFile(file, text);
  return text;
}

function attrs(s) {
  const out = {};
  for (const m of s.matchAll(/([\w:-]+)="([^"]*)"/g)) out[m[1]] = m[2];
  return out;
}

/**
 * Đọc một file SVG của KanjiVG.
 * Thành phần là các nhóm con trực tiếp của nhóm chữ; nhóm cùng thành phần bị tách đôi (kvg:part) được gộp lại.
 */
export function parseSvg(svg) {
  const strokes = [];
  const comp = [];
  const parts = [];
  const partIndex = new Map();
  const numbers = [];
  const stack = [];
  let inNumbers = false;
  let textAt = null;
  for (const m of svg.matchAll(/<(\/?)(g|path|text)\b([^>]*?)(\/?)>|([^<]+)/g)) {
    const [, closing, tag, rawAttrs, selfClosing, text] = m;
    if (text !== undefined) {
      if (textAt && text.trim()) numbers[Number(text.trim()) - 1] = textAt;
      continue;
    }
    if (tag === 'g') {
      if (closing) {
        stack.pop();
        continue;
      }
      const a = attrs(rawAttrs);
      if (a.id?.startsWith('kvg:StrokeNumbers')) inNumbers = true;
      stack.push(a);
      continue;
    }
    if (tag === 'text') {
      if (closing) textAt = null;
      else {
        const t = attrs(rawAttrs).transform?.match(/matrix\(1 0 0 1 ([\d.]+) ([\d.]+)\)/);
        textAt = t && inNumbers ? [Number(t[1]), Number(t[2])] : null;
      }
      continue;
    }
    if (tag === 'path' && !closing) {
      const a = attrs(rawAttrs);
      if (!a.d) continue;
      strokes.push(a.d.replace(/\s+/g, ' ').trim());
      // stack[0]: nhóm StrokePaths, stack[1]: nhóm chữ, stack[2]: thành phần trực tiếp.
      const top = stack[2];
      if (!top || !top['kvg:element']) {
        comp.push(-1);
        continue;
      }
      const key = top['kvg:part'] ? `${top['kvg:element']}|part` : top.id;
      if (!partIndex.has(key)) {
        partIndex.set(key, parts.length);
        const p = { e: top['kvg:element'] };
        if (top['kvg:original']) p.o = top['kvg:original'];
        if (top['kvg:position']) p.pos = top['kvg:position'];
        if (top['kvg:radical']) p.r = top['kvg:radical'];
        parts.push(p);
      }
      comp.push(partIndex.get(key));
      if (selfClosing === undefined) continue;
    }
  }
  return { s: strokes, c: comp, p: parts, n: numbers };
}

function licenseOf(svg) {
  return svg.match(/<!--([\s\S]*?)-->/)?.[1].trim() ?? '';
}

async function main() {
  await mkdir(cacheDir, { recursive: true });
  await mkdir(outDir, { recursive: true });
  const chars = await allKanji();
  const index = {};
  const missing = [];
  let license = '';
  let next = 0;
  async function worker() {
    while (next < chars.length) {
      const ch = chars[next++];
      const svg = await fetchSvg(ch);
      if (!svg) {
        missing.push(ch);
        continue;
      }
      license ||= licenseOf(svg);
      const data = parseSvg(svg);
      await writeFile(join(outDir, `${hexOf(ch)}.json`), JSON.stringify(data));
      index[ch] = { n: data.s.length, p: data.p };
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker));
  const sorted = Object.fromEntries(chars.filter((c) => index[c]).map((c) => [c, index[c]]));
  await writeFile(partsFile, `${JSON.stringify(sorted, null, 0).replace(/\},"/g, '},\n"')}\n`);
  await writeFile(
    join(outDir, 'LICENSE.txt'),
    `Dữ liệu nét chữ trong thư mục này được chuyển từ KanjiVG (http://kanjivg.tagaini.net),\n` +
      `giấy phép Creative Commons Attribution-Share Alike 3.0 (https://creativecommons.org/licenses/by-sa/3.0/).\n` +
      `Bản chuyển đổi (JSON) cũng theo giấy phép này. Tạo bằng scripts/kanjivg.mjs.\n\n${license}\n`,
  );
  console.log(`${Object.keys(sorted).length}/${chars.length} chữ.${missing.length ? ` Không có trong KanjiVG: ${missing.join(' ')}` : ''}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
