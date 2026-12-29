/**
 * Smoke test chạy GAME THẬT trong Chrome headless.
 *
 * Vì sao cần, khi đã có 408 unit test: toàn bộ lỗi dưới đây lọt qua unit test,
 * qua tsc, qua eslint, và qua cả hai lượt đọc mã — chỉ lộ ra khi game chạy:
 *   - một nhát đánh ăn sát thương 8 lần (hitbox bật 140-200ms, không có sổ ghi)
 *   - `Juice.reset()` nổ lúc SHUTDOWN, làm hỏng việc chuyển scene
 *   - `scene.restart()` cộng dồn state: 2 cột ấn thành 4 sau một lần chết
 *   - `JustDown` bị đọc hai lần/frame nên hộp thoại không sang node kế
 *   - bắt được quái nhưng không vào đội
 *
 * Chạy:
 *   npm run build && npm run preview &
 *   node tests/e2e/smoke.mjs                      # mặc định http://localhost:4173
 *   node tests/e2e/smoke.mjs http://localhost:5173
 *
 * Cần Playwright (KHÔNG phải phụ thuộc của dự án — cài tạm khi cần):
 *   npm i -D playwright && npx playwright install chrome
 *
 * Thoát mã 1 nếu có bất kỳ kiểm tra nào hỏng -> dùng được trong CI.
 */
import { chromium } from 'playwright';

const URL = process.argv[2] ?? 'http://localhost:4173/';

let failures = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'OK  ' : 'HỎNG'}  ${name}${detail ? `  — ${detail}` : ''}`);
};

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });

const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => {
  if (m.type() === 'error' && !m.text().includes('favicon')) errors.push(`console: ${m.text()}`);
});

/** Giữ phím ~1 frame rưỡi: `press()` tức thì bị Phaser nuốt trong cùng một frame. */
const tap = async (key, hold = 85, gap = 110) => {
  await page.keyboard.down(key);
  await page.waitForTimeout(hold);
  await page.keyboard.up(key);
  await page.waitForTimeout(gap);
};
const scene = () =>
  page.evaluate(() => {
    const live = window.__game.scene.getScenes(true);
    const s = live.find((x) => x.player);
    if (!s) return null;
    return {
      key: s.scene.key,
      x: Math.round(s.player.x),
      hp: s.player.hp,
      locked: s.player.movementLocked,
      dialogue: s.dialogue?.isOpen ?? false,
      enemies: s.enemies ? [...s.liveEnemies()].length : null,
      pillars: s.pillars ? s.pillars.filter((p) => !p.isBroken).length : null,
      party: s.state.party.length,
      gems: s.state.inventory.ngoc_thuong ?? 0,
      inventory: { ...s.state.inventory },
      rescued: s.state.maps.map1_rung_tap_su?.rescued ?? false,
    };
  });
const clearDialogue = async (max = 30) => {
  for (let i = 0; i < max; i += 1) {
    const s = await scene();
    if (!s?.dialogue) return;
    await tap('Space', 80, 80);
  }
};

// ---------- 1. Khởi động ----------
await page.goto(URL, { waitUntil: 'networkidle' });
await page.waitForTimeout(2300);
check('game khởi động và dựng được Map 0', (await scene())?.key === 'Hub');
check('cảnh nhập môn tự chiếu', (await scene())?.dialogue === true);

// ---------- 2. Thoại đi tiếp được ----------
await clearDialogue();
check('bấm Space qua được hết thoại', (await scene())?.dialogue === false);

// ---------- 3. Chuyển scene ----------
await page.evaluate(() => window.__game.scene.getScene('Hub').scene.start('Forest'));
await page.waitForTimeout(1700);
await clearDialogue();
check('chuyển sang Map 1 không nổ', (await scene())?.key === 'Forest');

const forest = await scene();
check('đúng 2 Cột Phong Ấn (không cộng dồn)', forest?.pillars === 2, `thấy ${forest?.pillars}`);
check('đúng 8 quái thường', forest?.enemies === 8, `thấy ${forest?.enemies}`);

// ---------- 4. MỘT nhát đánh = MỘT lần ăn sát thương ----------
await page.evaluate(() => {
  const s = window.__game.scene.getScenes(true).find((x) => x.player);
  const e = [...s.liveEnemies()][0];
  e.think = () => {};
  window.__hits = [];
  const real = e.takeDamage.bind(e);
  e.takeDamage = (a, f) => {
    const r = real(a, f);
    if (r > 0) window.__hits.push(r);
    return r;
  };
  const step = s.sys.sceneUpdate;
  s.sys.sceneUpdate = function (t, d) {
    e.setPosition(s.player.x + 14, s.player.y + 4);
    step.call(this, t, d);
  };
});
await page.waitForTimeout(400);
await tap('j', 80, 900);
const hits = await page.evaluate(() => window.__hits);
check('một nhát chỉ ăn sát thương MỘT lần', hits.length === 1, `ăn ${hits.length} lần: ${hits}`);
check('sát thương nhát 1 = 11 (12 trừ giáp def 4)', hits[0] === 11, `nhận ${hits[0]}`);

// ---------- 5. Khoá 0,5s sau nhát 3 rồi phải nhả ----------
await page.waitForTimeout(1200);
await tap('j', 70, 180);
await tap('j', 70, 180);
await tap('j', 70, 60);
const during = await scene();
check('sau nhát 3 thì bị khoá', during?.locked === true);
await page.waitForTimeout(900);
const after = await scene();
check('hết 0,5s thì nhả khoá', after?.locked === false);

// ---------- 6. Ném ngọc ----------
await page.evaluate(() => {
  const s = window.__game.scene.getScenes(true).find((x) => x.player);
  const e = [...s.liveEnemies()][0];
  e.setPosition(s.player.x + 20, s.player.y);
  e.hp = e.monster.maxHp; // các bước trên đã đánh nó xuống dưới ngưỡng bắt
  window.__target = e;
});
const beforeBlocked = (await scene())?.gems;
await tap('i', 80, 500);
check('bắt quái đầy máu bị chặn mà KHÔNG mất ngọc', (await scene())?.gems === beforeBlocked);

await page.evaluate(() => {
  const s = window.__game.scene.getScenes(true).find((x) => x.player);
  window.__target.hp = 1;
  s.rng = { ...s.rng, nextInt: () => 0 }; // ép trúng
});
await tap('i', 80, 700);
const caught = await scene();
check('bắt được thì quái VÀO ĐỘI', caught?.party === 1, `đội có ${caught?.party}`);
check(
  'bắt thành công thì trừ đúng 1 ngọc',
  caught?.gems === beforeBlocked - 1,
  `trước ${beforeBlocked}, sau ${caught?.gems}`,
);

// ---------- 7. Trọn nhịp Màn 1 ----------
await page.evaluate(() => {
  const s = window.__game.scene.getScenes(true).find((x) => x.player);
  s.pillars.forEach((p, i) => {
    for (let k = 0; k < 10; k += 1) p.hit(s.time.now + i * 20_000 + k * 500);
  });
});
await page.waitForTimeout(700);
await clearDialogue();
const bossUp = await page.evaluate(
  () => window.__game.scene.getScenes(true).find((x) => x.player).boss !== null,
);
check('phá đủ 2 cột thì Lang Ám xuất hiện', bossUp);

await page.evaluate(() => {
  const s = window.__game.scene.getScenes(true).find((x) => x.player);
  for (let i = 0; i < 80 && s.boss; i += 1) s.boss.takeDamage(30, s.player.x);
});
await page.waitForTimeout(1000);
await clearDialogue();
const end = await scene();
check('hạ boss thì cứu được người', end?.rescued === true);
check('boss rơi nguyên liệu', end?.inventory.manh_hoa > 0, JSON.stringify(end?.inventory));

// ---------- 8. Không có lỗi runtime nào ----------
check('không lỗi console / pageerror', errors.length === 0, [...new Set(errors)].slice(0, 3).join(' | '));

await browser.close();
console.log(failures === 0 ? '\nTẤT CẢ ĐỀU ĐẠT' : `\n${failures} KIỂM TRA HỎNG`);
process.exit(failures === 0 ? 0 : 1);
