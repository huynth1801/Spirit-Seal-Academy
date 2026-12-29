/**
 * Khung chạy e2e: mở game thật trong Chrome, ghi kết quả + ảnh chụp + lỗi
 * console kèm VỊ TRÍ, rồi xuất một bản báo cáo HTML.
 *
 * Mục đích không phải "cho test xanh" mà là để khi hỏng thì biết hỏng Ở ĐÂU:
 * mỗi mục hỏng đều đính ảnh chụp đúng thời điểm và vị trí file:dòng nếu có.
 */
import { chromium } from 'playwright';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

export async function createRun({ url, outDir }) {
  await rm(outDir, { recursive: true, force: true });
  await mkdir(path.join(outDir, 'shots'), { recursive: true });

  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });

  const problems = [];
  page.on('pageerror', (e) => {
    problems.push({ kind: 'pageerror', text: e.message, where: firstFrame(e.stack) });
  });
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    if (m.text().includes('favicon')) return;
    const l = m.location();
    problems.push({
      kind: 'console.error',
      text: m.text(),
      where: l?.url ? `${l.url}:${l.lineNumber}:${l.columnNumber}` : '',
    });
  });

  const results = [];
  let current = { title: 'Chung', items: [] };
  const sections = [current];
  let shotSeq = 0;

  const h = {
    page,
    url,

    section(title) {
      current = { title, items: [] };
      sections.push(current);
    },

    /**
     * Chụp một khoảnh khắc NGẮN (cửa sổ đỡ chỉ 180ms, còn chụp ảnh mất gần ngần
     * ấy). Đóng băng vòng lặp game, chụp, rồi chạy tiếp — nếu không thì ảnh luôn
     * rơi vào lúc hiệu ứng đã tắt.
     */
    async freezeShot(caption, trigger, settleMs = 80) {
      await page.evaluate(trigger);
      // Cho hiệu ứng bung chạy xong trước khi đóng băng, nếu không thì ảnh chụp
      // được cung chắn lúc còn 55% cỡ thật — nhìn ra khác hẳn lúc chơi.
      await page.waitForTimeout(settleMs);
      await page.evaluate(() => { window.__game.loop.sleep(); });
      const file = await h.shot(caption);
      await page.evaluate(() => { window.__game.loop.wake(); });
      return file;
    },

    /** Chụp màn hình vào báo cáo. Trả về đường dẫn tương đối để nhúng vào HTML. */
    async shot(caption) {
      shotSeq += 1;
      const file = `shots/${String(shotSeq).padStart(2, '0')}.png`;
      await page.screenshot({ path: path.join(outDir, file) });
      current.items.push({ type: 'shot', file, caption });
      return file;
    },

    /**
     * Một khẳng định. `detail` là bằng chứng số liệu — luôn ghi, kể cả khi đạt,
     * để báo cáo đọc được mà không phải chạy lại.
     */
    check(name, ok, detail = '') {
      const item = { type: 'check', name, ok: Boolean(ok), detail: String(detail) };
      current.items.push(item);
      results.push(item);
      console.log(`${item.ok ? 'OK  ' : 'HỎNG'}  ${name}${detail ? `  — ${detail}` : ''}`);
      return item.ok;
    },

    /** Chụp ảnh kèm theo khi kiểm tra HỎNG — bằng chứng tại hiện trường. */
    async checkShot(name, ok, detail = '') {
      const passed = h.check(name, ok, detail);
      if (!passed) await h.shot(`BẰNG CHỨNG HỎNG: ${name}`);
      return passed;
    },

    /** Giữ phím ~1 frame rưỡi: `press()` tức thì bị Phaser nuốt trong cùng frame. */
    async tap(key, hold = 85, gap = 110) {
      await page.keyboard.down(key);
      await page.waitForTimeout(hold);
      await page.keyboard.up(key);
      await page.waitForTimeout(gap);
    },

    problems,
    sections,
    results,
  };

  return { h, browser, finish: (meta) => writeReport({ outDir, sections, results, problems, meta }) };
}

function firstFrame(stack = '') {
  const line = stack.split('\n').find((l) => l.includes('http'));
  return line ? line.trim().replace(/^at\s+/, '') : '';
}

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

async function writeReport({ outDir, sections, results, problems, meta }) {
  const failed = results.filter((r) => !r.ok);
  const ok = results.length - failed.length;

  const body = sections
    .filter((s) => s.items.length > 0)
    .map((s) => {
      const rows = s.items
        .map((it) =>
          it.type === 'shot'
            ? `<figure><img src="${it.file}" alt="${esc(it.caption)}"><figcaption>${esc(it.caption)}</figcaption></figure>`
            : `<div class="chk ${it.ok ? 'ok' : 'bad'}"><span class="tag">${it.ok ? 'ĐẠT' : 'HỎNG'}</span>
                 <span class="nm">${esc(it.name)}</span>
                 ${it.detail ? `<span class="dt">${esc(it.detail)}</span>` : ''}</div>`,
        )
        .join('\n');
      return `<section><h2>${esc(s.title)}</h2>${rows}</section>`;
    })
    .join('\n');

  const problemList = problems.length
    ? problems
        .map(
          (p) =>
            `<li><b>${esc(p.kind)}</b> ${esc(p.text)}${p.where ? `<br><code>${esc(p.where)}</code>` : ''}</li>`,
        )
        .join('')
    : '<li class="none">Không có lỗi console / pageerror nào.</li>';

  const failList = failed.length
    ? failed.map((f) => `<li>${esc(f.name)}${f.detail ? ` — <code>${esc(f.detail)}</code>` : ''}</li>`).join('')
    : '<li class="none">Không có mục nào hỏng.</li>';

  const html = `<!doctype html>
<html lang="vi"><head><meta charset="utf-8">
<title>Báo cáo E2E — Spirit Seal Academy</title>
<style>
 :root{--bg:#14141c;--fg:#e8e8f0;--mut:#9a9ab0;--ok:#4ec77f;--bad:#ff6b6b;--card:#1e1e2a;--line:#2e2e3e}
 *{box-sizing:border-box}
 body{margin:0;padding:28px;background:var(--bg);color:var(--fg);
      font:14px/1.6 ui-sans-serif,-apple-system,"Segoe UI",sans-serif}
 h1{margin:0 0 4px;font-size:22px} h2{font-size:15px;margin:26px 0 10px;color:var(--mut);
    text-transform:uppercase;letter-spacing:.08em;border-bottom:1px solid var(--line);padding-bottom:6px}
 .meta{color:var(--mut);margin-bottom:18px;font-size:13px}
 .sum{display:flex;gap:10px;flex-wrap:wrap;margin:16px 0 24px}
 .box{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px 16px;min-width:120px}
 .box b{display:block;font-size:26px;line-height:1.2}
 .box.ok b{color:var(--ok)} .box.bad b{color:var(--bad)}
 .box span{color:var(--mut);font-size:12px}
 .chk{display:flex;gap:10px;align-items:baseline;padding:7px 10px;border-radius:7px;margin:3px 0;background:var(--card)}
 .chk.bad{background:#361f23;border-left:3px solid var(--bad)}
 .tag{font-size:11px;font-weight:700;min-width:42px}
 .ok .tag{color:var(--ok)} .bad .tag{color:var(--bad)}
 .nm{flex:1} .dt{color:var(--mut);font-size:12px;font-family:ui-monospace,monospace}
 figure{margin:14px 0;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px;max-width:980px}
 img{width:100%;border-radius:6px;display:block;image-rendering:pixelated}
 figcaption{color:var(--mut);font-size:12px;margin-top:8px}
 ul{padding-left:20px} li{margin:6px 0} .none{color:var(--mut);list-style:none;margin-left:-20px}
 code{background:#000;padding:1px 6px;border-radius:4px;font-size:12px;color:#ffb4a8}
</style></head><body>
<h1>Báo cáo E2E — Spirit Seal Academy</h1>
<div class="meta">${esc(meta.when)} · ${esc(meta.url)} · Chrome headless 960×540</div>
<div class="sum">
  <div class="box ok"><b>${ok}</b><span>đạt</span></div>
  <div class="box ${failed.length ? 'bad' : ''}"><b>${failed.length}</b><span>hỏng</span></div>
  <div class="box ${problems.length ? 'bad' : ''}"><b>${problems.length}</b><span>lỗi runtime</span></div>
</div>
<section><h2>Mục hỏng</h2><ul>${failList}</ul></section>
<section><h2>Lỗi console / pageerror (kèm vị trí)</h2><ul>${problemList}</ul></section>
${body}
</body></html>`;

  await writeFile(path.join(outDir, 'index.html'), html, 'utf8');
  return { ok, failed: failed.length, problems: problems.length };
}
