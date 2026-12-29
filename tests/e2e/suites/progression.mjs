/**
 * Bộ 6 — Các lỗi tiến độ và công bằng (memory/backlog.md B-20…B-31).
 *
 * ĐẶT CUỐI CÙNG: bộ này gọi `scene.restart()` để kiểm chuyện nạp lại màn, nên
 * nó phá trạng thái của mọi bộ chạy sau.
 */
import { clearDialogue } from './smoke.mjs';

export async function run(h) {
  const { page } = h;
  h.section('14. Tiến độ và công bằng');
  await clearDialogue(h);

  // ---------- B-24: đợt quái 2 phải CHỜ trigger ----------
  const wave = await page.evaluate(async () => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    const trước = { chờ: s.pendingWaves.length, trong_màn: s.enemies.getLength() };
    s.onTriggerEffect({ verb: 'spawn_wave', target: 'forest_wave_2' });
    await new Promise((r) => setTimeout(r, 200));
    return { trước, sau: { chờ: s.pendingWaves.length, trong_màn: s.enemies.getLength() } };
  });
  h.check(
    'quái đợt 2 NẰM CHỜ chứ không vào màn sẵn từ đầu',
    wave.trước.chờ > 0,
    `${wave.trước.chờ} con đang chờ, ${wave.trước.trong_màn} con trong màn`,
  );
  h.check(
    'trigger spawn_wave thả đúng số quái đang chờ ra màn',
    wave.sau.chờ === 0 && wave.sau.trong_màn === wave.trước.trong_màn + wave.trước.chờ,
    `còn chờ ${wave.sau.chờ}, trong màn ${wave.trước.trong_màn} → ${wave.sau.trong_màn}`,
  );

  // ---------- B-22: thoại phải treo vật lý ----------
  const treo = await page.evaluate(async () => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    const e = [...s.liveEnemies()][0];
    e.setPosition(s.player.x + 14, s.player.y);
    e.body.setVelocityX(-200);
    const máu_trước = s.player.hp;
    s.playScene('act1_rung_tap_su');
    await new Promise((r) => setTimeout(r, 900));
    return {
      thoại: s.dialogue.isOpen,
      vật_lý_treo: s.physics.world.isPaused,
      máu_trước,
      máu_sau: s.player.hp,
      hàng_đợi: s.pendingScenes.length,
    };
  });
  h.check('thoại mở thì vật lý bị treo', treo.thoại && treo.vật_lý_treo, `isPaused=${treo.vật_lý_treo}`);
  h.check(
    'đang đọc thoại thì quái KHÔNG gặm máu (người chơi bị khoá, không phản kháng được)',
    treo.máu_sau === treo.máu_trước,
    `máu ${treo.máu_trước} → ${treo.máu_sau}`,
  );

  // ---------- B-21: cảnh thoại xin chiếu lúc đang bận phải vào hàng đợi ----------
  // Đo MỨC CHÊNH, không phải con số tuyệt đối: hàng đợi có thể đã có sẵn cảnh
  // từ bộ chạy trước, và bài kiểm này nói về "có xếp hàng không", không phải
  // "hàng đợi đang rỗng".
  const xếp = await page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    window.__after = 0;
    const trước = s.pendingScenes.length;
    s.playScene('act1_rescue', () => { window.__after += 1; });
    return { trước, sau: s.pendingScenes.length };
  });
  h.check('xin chiếu cảnh khác lúc đang có thoại → vào hàng đợi, không bị vứt',
    xếp.sau === xếp.trước + 1, `hàng đợi ${xếp.trước} → ${xếp.sau}`);

  await clearDialogue(h, 80);
  const sau = await page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    return { after: window.__after, còn: s.pendingScenes.length, thả: !s.physics.world.isPaused };
  });
  h.check(
    'callback của cảnh BỊ HOÃN vẫn chạy (đây là chỗ gọi markRescued — mất nó là kẹt tiến độ)',
    sau.after === 1,
    `chạy ${sau.after} lần, hàng đợi còn ${sau.còn}`,
  );
  h.check('đọc xong thoại thì vật lý được thả ra', sau.thả, `isPaused=${!sau.thả}`);

  // ---------- B-31: bấm hụt Nén Ấn không được ăn hồi chiêu ----------
  const ấn = await page.evaluate(async () => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    const c = s.combat;
    c.sealReadyAt = 0;
    c.beginSealCharge?.(s.time.now);
    c.sealChargeFrom = s.time.now;             // giả lập một cú chạm tay rất ngắn
    await new Promise((r) => setTimeout(r, 120));
    const kết_quả = c.releaseSeal();
    return { nổ: kết_quả !== null, hồi_chiêu_còn: Math.max(0, Math.round(c.sealReadyAt - s.time.now)) };
  });
  h.check('giữ quá ngắn thì Nén Ấn KHÔNG nổ', ấn.nổ === false, `kết quả = ${ấn.nổ}`);
  h.check(
    'và cũng KHÔNG bị khoá hồi chiêu — không phạt người chơi vì một hành động chưa xảy ra',
    ấn.hồi_chiêu_còn === 0,
    `còn khoá ${ấn.hồi_chiêu_còn}ms`,
  );

  // ---------- B-30: Trúc Linh đang thủ không xoay mặt tức thì ----------
  const thủ = await page.evaluate(async () => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    const g = [...s.liveEnemies()].find((e) => e.monster.id === 'truc_linh');
    if (!g) return { bỏ_qua: 'không có Trúc Linh sống' };
    s.player.setPosition(g.x + 30, g.y);       // đứng trước mặt cho nó dựng khiên
    for (let i = 0; i < 20; i++) { g.tick(s.player.x, s.player.y, s.time.now + i * 30); }
    const hướng_trước = g.facing;
    s.player.setPosition(g.x - 30, g.y);       // vòng ra sau lưng
    const t0 = s.time.now;
    g.tick(s.player.x, s.player.y, t0 + 100);
    const ngay_sau = g.facing;
    g.tick(s.player.x, s.player.y, t0 + 1200); // chờ quá turnDelayMs
    return { hướng_trước, ngay_sau, sau_khi_chờ: g.facing };
  });
  if (thủ.bỏ_qua) {
    h.check('Trúc Linh: đang thủ thì không quay mặt tức thì', false, thủ.bỏ_qua);
  } else {
    h.check(
      'vòng ra sau lưng Trúc Linh đang thủ thì nó KHÔNG quay lại ngay (có cửa sổ đánh lưng)',
      thủ.ngay_sau === thủ.hướng_trước,
      `hướng ${thủ.hướng_trước} → ${thủ.ngay_sau}`,
    );
    h.check(
      'nhưng đứng sau lưng đủ lâu thì nó quay lại — không cho chém miễn phí mãi',
      thủ.sau_khi_chờ !== thủ.hướng_trước,
      `sau khi chờ: ${thủ.sau_khi_chờ}`,
    );
  }

  // ---------- B-20: nạp lại màn KHÔNG được ăn lại phần thưởng ----------
  const farm = await page.evaluate(async () => {
    const chờ = (ms) => new Promise((r) => setTimeout(r, ms));
    const S = () => window.__game.scene.getScenes(true).find((x) => x.player);
    let s = S();
    const đá = () => S().state.inventory.da_nang_cap ?? 0;

    s.player.setPosition(s.chest.x, s.chest.y);
    const trước = đá();
    s.tickChest({ interact: true });
    const sau_khi_mở = đá();

    s.state = { ...s.state, maps: { ...s.state.maps,
      map1_rung_tap_su: { ...s.state.maps.map1_rung_tap_su, clearedBoss: true, rescued: true } } };
    s.persist();
    s.scene.restart();
    await chờ(2400);
    s = S();
    s.pillarsBroken = 2;
    s.spawnBoss();
    await chờ(200);
    return { trước, sau_khi_mở, sau_khi_nạp_lại: đá(),
             rương_dựng_lại: s.chest !== null, boss_sống_lại: s.boss !== null,
             lồng_mở_sẵn: s.cage?.isOpen === true, runAttempt: s.state.runAttempt };
  });
  h.check('mở rương lần đầu thì ĐƯỢC quà', farm.sau_khi_mở === farm.trước + 1, `${farm.trước} → ${farm.sau_khi_mở}`);
  h.check('nạp lại màn thì rương KHÔNG dựng lại', farm.rương_dựng_lại === false, `có rương = ${farm.rương_dựng_lại}`);
  h.check('và kho KHÔNG cộng thêm lần nữa (hết farm vô hạn)', farm.sau_khi_nạp_lại === farm.sau_khi_mở,
          `${farm.sau_khi_mở} → ${farm.sau_khi_nạp_lại}`);
  h.check('boss đã hạ thì KHÔNG sống lại khi vào màn lần nữa', farm.boss_sống_lại === false, `có boss = ${farm.boss_sống_lại}`);
  h.check('màn đã cứu xong thì lồng mở sẵn, không diễn lại cảnh cứu người', farm.lồng_mở_sẵn, `lồng mở = ${farm.lồng_mở_sẵn}`);
  h.check('mỗi lần vào màn, bộ đếm RNG nhích lên — thử lại không lặp chuỗi cũ',
          farm.runAttempt >= 2, `runAttempt = ${farm.runAttempt}`);

  await h.shot('Sau khi nạp lại màn đã hoàn thành — không rương, không boss, lồng mở sẵn');
}
