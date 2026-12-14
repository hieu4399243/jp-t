/**
 * Tạo ảnh xem trước cho các tài liệu PDF khai báo trong src/data/tai-lieu.json. Chỉ chạy trên macOS.
 *
 *   npm run tai-lieu                       tìm file PDF ở ~/Desktop
 *   npm run tai-lieu -- ~/Downloads/pdf    tìm ở thư mục khác
 *   npm run tai-lieu -- --lam-lai          làm lại ảnh của cả những tài liệu đã có ảnh
 *
 * Với mỗi tài liệu chưa có ảnh: tìm file `file` trong thư mục, cắt trang bìa và các trang `preview` thành ảnh
 * trong public/tai-lieu/<slug>/, rồi ghi số trang (`pages`), dung lượng (`bytes`), tỉ lệ trang (`ratio`) vào tai-lieu.json.
 * Chưa khai báo `preview` thì script tự chọn vài trang và ghi vào, sửa lại sau rồi chạy với --lam-lai.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const manifestPath = join(root, 'src/data/tai-lieu.json');
const swiftScript = join(root, 'scripts/pdf-preview.swift');

const args = process.argv.slice(2);
const redo = args.includes('--lam-lai');
const dirArg = args.find((a) => !a.startsWith('--'));
const pdfDir = dirArg ? resolve(dirArg.replace(/^~(?=$|\/)/, homedir())) : join(homedir(), 'Desktop');

if (process.platform !== 'darwin') {
  console.error('Script này dùng PDFKit của macOS nên chỉ chạy trên máy Mac.');
  process.exit(1);
}

const docs = JSON.parse(readFileSync(manifestPath, 'utf8'));
let failed = false;

for (const doc of docs) {
  const outDir = join(root, 'public/tai-lieu', doc.slug);
  const pages = (doc.preview ?? []).map((p) => p.page);
  const images = ['bia', ...pages].flatMap((name) => [`${name}.avif`, `${name}.jpg`]);
  const done = pages.length > 0 && doc.pages && doc.bytes && doc.ratio && images.every((f) => existsSync(join(outDir, f)));
  if (done && !redo) {
    console.log(`✓ ${doc.slug}: đã có ảnh`);
    continue;
  }

  const pdf = join(pdfDir, doc.file);
  if (!existsSync(pdf)) {
    console.error(`✗ ${doc.slug}: không thấy file "${doc.file}" trong ${pdfDir}`);
    failed = true;
    continue;
  }

  console.log(`… ${doc.slug}: đang cắt ${pages.length ? `trang ${pages.join(', ')}` : 'các trang tự chọn'}`);
  // Xoá ảnh cũ để không sót ảnh của trang đã bỏ khỏi `preview`.
  rmSync(outDir, { recursive: true, force: true });
  let info;
  try {
    const out = execFileSync('swift', [swiftScript, pdf, outDir, ...pages.map(String)], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    info = JSON.parse(out.trim().split('\n').at(-1));
  } catch {
    console.error(`✗ ${doc.slug}: cắt ảnh không thành công`);
    failed = true;
    continue;
  }

  if (!pages.length) doc.preview = info.preview.map((page) => ({ page, caption: '' }));
  doc.pages = info.pages;
  doc.bytes = statSync(pdf).size;
  doc.ratio = info.ratio;
  console.log(`✓ ${doc.slug}: ${info.pages} trang, xem thử trang ${info.preview.join(', ')}`);
}

writeFileSync(manifestPath, `${JSON.stringify(docs, null, 2)}\n`);
if (failed) process.exit(1);
