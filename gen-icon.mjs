import { chromium } from 'playwright';
import path from 'path';
import { pathToFileURL } from 'url';
import fs from 'fs';

const svgPath = path.resolve('assets/icon.svg');
const url = pathToFileURL(svgPath).href;
const b = await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});

const sizes = [16, 24, 32, 48, 64, 128, 256];
const pngBuffers = {};

for (const s of sizes) {
  const p = await b.newPage({viewport:{width:s, height:s}, deviceScaleFactor:1});
  await p.goto(url, {waitUntil:'domcontentloaded'});
  await p.waitForTimeout(200);
  const buf = await p.screenshot({type:'png'});
  pngBuffers[s] = buf;
  await p.close();
}
await b.close();

// ===== 组装 ICO（内嵌 PNG，现代 Windows 完全支持） =====
function buildICO(pngs) {
  const count = pngs.length;
  // ICONDIR 头（6 字节）
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);      // reserved
  header.writeUInt16LE(1, 2);      // type: 1 = icon
  header.writeUInt16LE(count, 4);  // count

  // ICONDIRENTRY 每个 16 字节
  const entries = [];
  let offset = 6 + count * 16;
  const sorted = pngs.sort((a,b)=>a.size-b.size);
  for (const {size, buf} of sorted) {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0); // width (0 = 256)
    e.writeUInt8(size >= 256 ? 0 : size, 1); // height
    e.writeUInt8(0, 2);  // palette
    e.writeUInt8(0, 3);  // reserved
    e.writeUInt16LE(1, 4);  // planes
    e.writeUInt16LE(32, 6); // bitcount
    e.writeUInt32LE(buf.length, 8); // size
    e.writeUInt32LE(offset, 12);    // offset
    entries.push(e);
    offset += buf.length;
  }

  const parts = [header, ...entries, ...sorted.map(x=>x.buf)];
  return Buffer.concat(parts);
}

const pngs = sizes.map(s=>({size:s, buf:pngBuffers[s]}));
const ico = buildICO(pngs);
fs.writeFileSync(path.resolve('assets/icon.ico'), ico);

// 同时输出一个 256 高清 png 备用
fs.writeFileSync(path.resolve('assets/icon-256.png'), pngBuffers[256]);

console.log('✅ ICO 已生成 assets/icon.ico，尺寸:', sizes.join(','));
console.log('   ICO 大小:', ico.length, '字节');
