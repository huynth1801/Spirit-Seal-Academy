/**
 * Chạy toàn bộ e2e trên GAME THẬT rồi xuất báo cáo HTML kèm ảnh chụp.
 *
 *   npm run build && npm run preview &
 *   npm run test:e2e
 *
 * Báo cáo: tests/e2e/report/index.html
 * Thoát mã 1 nếu có mục hỏng hoặc có lỗi runtime -> dùng được trong CI.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRun } from './lib.mjs';
import * as smoke from './suites/smoke.mjs';
import * as parry from './suites/parry.mjs';
import * as bond from './suites/bond.mjs';
import * as audio from './suites/audio.mjs';
import * as bounds from './suites/bounds.mjs';
import * as skills from './suites/skills.mjs';
import * as progression from './suites/progression.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const url = process.argv[2] ?? 'http://localhost:4173/';
const outDir = path.join(here, 'report');

const { h, browser, finish } = await createRun({ url, outDir });

let crashed = null;
try {
  for (const suite of [smoke, parry, bond, audio, bounds, skills, progression]) {
    await suite.run(h);
  }
} catch (err) {
  crashed = err;
  h.section('LỖI — bộ kiểm thử dừng giữa chừng');
  h.check(`bộ kiểm thử chạy hết: ${err.message}`, false, String(err.stack).split('\n')[1]?.trim() ?? '');
  await h.shot('Màn hình tại thời điểm bộ kiểm thử dừng');
}

h.section('11. Lỗi runtime');
h.check(
  'không có lỗi console / pageerror nào trong suốt phiên',
  h.problems.length === 0,
  h.problems.slice(0, 3).map((p) => `${p.text} @ ${p.where}`).join(' | '),
);

const summary = await finish({ when: new Date().toLocaleString('vi-VN'), url });
await browser.close();

const reportPath = path.join(outDir, 'index.html');
console.log(`\n${summary.ok} đạt · ${summary.failed} hỏng · ${summary.problems} lỗi runtime`);
console.log(`Báo cáo: ${reportPath}`);
process.exit(summary.failed === 0 && summary.problems === 0 && crashed === null ? 0 : 1);
