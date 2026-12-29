/**
 * Bộ 4 — Âm thanh, chạy trong game thật.
 *
 * Hai mục ở đây là CHỐT CHẶN CHO LỖI ĐÃ TỪNG XẢY RA, không phải kiểm cho đủ:
 *
 *  - Đổi màn thì nhạc màn cũ phải TẮT. Mỗi cảnh dựng một GameAudio riêng nên
 *    cảnh mới không biết gì về nhạc cảnh cũ — đã có lúc hai bản nhạc chồng lên
 *    nhau. Xem GameAudio.stopMusic().
 *  - Đổi màn TRONG LÚC trình duyệt còn khoá tiếng. Listener chờ-mở-khoá bám
 *    vào bộ quản lý âm thanh của CẢ GAME, sống lâu hơn cảnh, nên nó từng nổ
 *    sau khi cảnh đã chết và bật nhạc của màn cũ. Xem GameAudio.whenUnlocked().
 */
import { clearDialogue } from './smoke.mjs';

const SFX_COUNT = 10;
const MUSIC_COUNT = 2;

/** Bắc cầu vào sound.play để ghi lại mọi tiếng thật sự phát ra. */
const tapSounds = (page) =>
  page.evaluate(() => {
    const g = window.__game;
    if (g.sound.__tapped) { window.__sfx = []; return; }
    g.sound.__tapped = true;
    window.__sfx = [];
    const real = g.sound.play.bind(g.sound);
    g.sound.play = (key, cfg) => { window.__sfx.push(key); return real(key, cfg); };
  });

const soundsSince = async (page) => {
  const list = await page.evaluate(() => window.__sfx);
  await page.evaluate(() => { window.__sfx = []; });
  return list;
};

const playingMusic = (page) =>
  page.evaluate(() => window.__game.sound.getAllPlaying().map((s) => s.key).filter((k) => k.startsWith('music-')));

export async function run(h) {
  const { page } = h;
  h.section('12. Âm thanh');

  const cached = await page.evaluate(() => window.__game.cache.audio.getKeys());
  h.check(
    `đủ ${SFX_COUNT + MUSIC_COUNT} file âm thanh nạp vào cache`,
    cached.length === SFX_COUNT + MUSIC_COUNT,
    `${cached.length} khoá: ${cached.join(', ')}`,
  );

  const music = await playingMusic(page);
  h.check('đúng MỘT bản nhạc nền đang phát, không chồng nhau', music.length === 1, music.join(' + ') || 'không có bản nào');

  // ---- phím tắt tiếng ----
  await tapSounds(page);
  await h.tap('KeyM');
  const muted = await page.evaluate(() => window.__game.sound.mute);
  h.check('bấm M thì tắt tiếng', muted === true, `mute = ${muted}`);
  await h.tap('KeyM');
  const unmuted = await page.evaluate(() => window.__game.sound.mute);
  h.check('bấm M lần nữa thì bật lại tiếng', unmuted === false, `mute = ${unmuted}`);

  // ---- tiếng trúng đòn và tiếng quái chết ----
  await clearDialogue(h);
  await soundsSince(page);
  const killed = await page.evaluate(async () => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    const e = [...s.liveEnemies()][0];
    if (!e) return { ok: false, why: 'không còn quái sống' };
    e.hp = e.monster.maxHp;
    s.damageEnemy(e, 1, e.x - 30, 'light');          // một đòn nhẹ, chưa chết
    await new Promise((r) => setTimeout(r, 300));
    // 999 chứ không phải maxHp: takeDamage còn trừ giáp, nên đánh đúng bằng
    // máu tối đa thì quái vẫn sống sót với phần máu bằng đúng chỉ số giáp.
    s.damageEnemy(e, 999, e.x - 30, 'heavy');
    await new Promise((r) => setTimeout(r, 200));
    return { ok: true, dead: !e.active };
  });
  const combat = await soundsSince(page);
  h.check('đánh trúng quái thì có tiếng trúng đòn', combat.includes('sfx-hit'), combat.join(', ') || killed.why);
  h.check('quái chết thì có tiếng chết riêng', combat.includes('sfx-enemy-die'), combat.join(', '));

  // ---- nhịp nghỉ: hai tiếng giống nhau sát nhau chỉ phát một ----
  await soundsSince(page);
  await page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.audio);
    s.audio.play('sfx-hit');
    s.audio.play('sfx-hit'); // cùng một khung hình -> phải bị nhịp nghỉ chặn
  });
  const burst = (await soundsSince(page)).filter((k) => k === 'sfx-hit');
  h.check(
    'hai tiếng trúng đòn trong cùng một khung chỉ phát MỘT lần (nhịp nghỉ)',
    burst.length === 1,
    `phát ${burst.length} lần`,
  );

  await h.shot('Sau khi kiểm tra âm thanh — game vẫn chạy bình thường');

  // ---- trang mới: đường mở khoá của trình duyệt ----
  // browser.newPage() dựng context ngầm không cho mở thêm trang, nên phải đi
  // ngược lên Browser rồi mở một context mới.
  const freshContext = await page.context().browser().newContext({ viewport: { width: 960, height: 540 } });
  const fresh = await freshContext.newPage();
  const freshErrors = [];
  fresh.on('pageerror', (e) => freshErrors.push(String(e)));
  try {
    await fresh.goto(page.url(), { waitUntil: 'networkidle' });
    await fresh.waitForFunction(() => window.__game?.scene?.getScenes(true)?.length > 0, { timeout: 20000 });
    await fresh.waitForTimeout(1500);

    const before = await fresh.evaluate(() => ({
      locked: window.__game.sound.locked,
      playing: window.__game.sound.getAllPlaying().length,
    }));
    h.check(
      'chưa ai chạm vào trang thì tiếng còn khoá và chưa phát gì',
      before.locked === true && before.playing === 0,
      `locked=${before.locked}, đang phát=${before.playing}`,
    );

    // Đổi màn TRONG LÚC còn khoá, rồi mới chạm vào trang.
    await fresh.evaluate(() => { window.__game.scene.getScene('Hub').scene.start('Forest'); });
    await fresh.waitForTimeout(1500);
    await fresh.mouse.click(480, 270);
    await fresh.waitForTimeout(1200);

    const after = await playingMusic(fresh);
    h.check(
      'đổi màn lúc còn khoá tiếng: chỉ nhạc màn MỚI phát, nhạc màn cũ không sống lại',
      after.length === 1 && after[0] === 'music-forest',
      after.join(' + ') || 'không có bản nào',
    );
    h.check('trang mới không có lỗi runtime nào', freshErrors.length === 0, freshErrors.slice(0, 2).join(' | '));
  } finally {
    await freshContext.close();
  }
}
