/**
 * Bộ 1 — Vòng chơi cốt lõi. Mỗi mục ở đây khoá lại một lỗi ĐÃ TỪNG XẢY RA mà
 * unit test, tsc, eslint và hai lượt đọc mã đều bỏ sót; chỉ lộ khi game chạy thật.
 */

/** Đọc trạng thái scene đang sống. */
export const readScene = (page) =>
  page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    if (!s) return null;
    return {
      key: s.scene.key,
      x: Math.round(s.player.x),
      hp: s.player.hp,
      locked: s.player.movementLocked,
      guarding: s.player.isGuarding,
      parryBusy: s.player.isParryBusy,
      dialogue: s.dialogue?.isOpen ?? false,
      enemies: s.enemies ? [...s.liveEnemies()].length : null,
      pendingWave: s.pendingWaves?.length ?? 0,
      pillars: s.pillars ? s.pillars.filter((p) => !p.isBroken).length : null,
      party: s.state.party.length,
      bonds: s.state.party.map((c) => c.bond),
      ledger: { ...s.state.bondLedger },
      gems: s.state.inventory.ngoc_thuong ?? 0,
      inventory: { ...s.state.inventory },
      rescued: s.state.maps.map1_rung_tap_su?.rescued ?? false,
      boss: Boolean(s.boss),
    };
  });

export const clearDialogue = async (h, max = 30) => {
  for (let i = 0; i < max; i += 1) {
    const s = await readScene(h.page);
    if (!s?.dialogue) return;
    await h.tap('Space', 80, 80);
  }
};

export async function run(h) {
  const scene = () => readScene(h.page);

  h.section('1. Khởi động và hộp thoại');
  await h.page.goto(h.url, { waitUntil: 'networkidle' });
  await h.page.waitForTimeout(2300);
  h.check('game khởi động và dựng được Map 0', (await scene())?.key === 'Hub');
  h.check('cảnh nhập môn tự chiếu', (await scene())?.dialogue === true);
  await h.shot('Map 0 — Trường Học, cảnh nhập môn tự chiếu');

  await clearDialogue(h);
  h.check('bấm Space qua được hết thoại', (await scene())?.dialogue === false);

  h.section('2. Chuyển màn và dựng cảnh');
  await h.page.evaluate(() => window.__game.scene.getScene('Hub').scene.start('Forest'));
  await h.page.waitForTimeout(1700);
  await clearDialogue(h);
  h.check('chuyển sang Map 1 không nổ', (await scene())?.key === 'Forest');

  const forest = await scene();
  h.check('đúng 2 Cột Phong Ấn (không cộng dồn sau restart)', forest?.pillars === 2, `thấy ${forest?.pillars}`);
  // 6 con vào màn ngay + 2 con đợt 2 nằm chờ `spawn_wave` khi vỡ Cột Ấn 1
  // (docs/03 §Màn 1). Tổng vẫn phải đúng 8: không mất, không nhân đôi con nào.
  h.check(
    'đúng 6 quái vào màn ngay, 2 con đợt 2 nằm chờ — tổng vẫn 8',
    forest?.enemies === 6 && forest?.pendingWave === 2,
    `trong màn ${forest?.enemies}, chờ ${forest?.pendingWave}`,
  );
  await h.shot('Map 1 — Rừng Tập Sự, 2 cột ấn + 8 quái');

  h.section('3. Combo: một nhát = một lần sát thương');
  await h.page.evaluate(() => {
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
  await h.page.waitForTimeout(400);
  await h.tap('j', 80, 900);
  const hits = await h.page.evaluate(() => window.__hits);
  h.check('một nhát chỉ ăn sát thương MỘT lần', hits.length === 1, `ăn ${hits.length} lần: ${hits}`);
  h.check('sát thương nhát 1 = 11 (12 trừ giáp def 4)', hits[0] === 11, `nhận ${hits[0]}`);

  h.section('4. Khoá 0,5s sau nhát kết');
  await h.page.waitForTimeout(1200);
  await h.tap('j', 70, 180);
  await h.tap('j', 70, 180);
  await h.tap('j', 70, 60);
  h.check('sau nhát 3 thì bị khoá', (await scene())?.locked === true);
  await h.page.waitForTimeout(900);
  h.check('hết 0,5s thì nhả khoá', (await scene())?.locked === false);

  h.section('5. Bắt quái bằng ngọc');
  await h.page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    const e = [...s.liveEnemies()][0];
    e.setPosition(s.player.x + 20, s.player.y);
    e.hp = e.monster.maxHp; // các bước trên đã đánh nó xuống dưới ngưỡng bắt
    window.__target = e;
  });
  const beforeBlocked = (await scene())?.gems;
  await h.tap('i', 80, 500);
  h.check(
    'bắt quái đầy máu bị chặn mà KHÔNG mất ngọc',
    (await scene())?.gems === beforeBlocked,
    `ngọc vẫn ${beforeBlocked}`,
  );

  await h.page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    window.__target.hp = 1;
    s.rng = { ...s.rng, nextInt: () => 0 }; // ép trúng
  });
  await h.tap('i', 80, 700);
  const caught = await scene();
  h.check('bắt được thì quái VÀO ĐỘI', caught?.party === 1, `đội có ${caught?.party}`);
  h.check(
    'bắt thành công thì trừ đúng 1 ngọc',
    caught?.gems === beforeBlocked - 1,
    `trước ${beforeBlocked}, sau ${caught?.gems}`,
  );
  await h.shot('Đã bắt được đồng hành — đội có 1');
}
