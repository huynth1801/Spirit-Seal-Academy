/**
 * Bộ 3 — Gắn Bó (docs/02 §5.2) nối vào vòng chơi, và độ mượt khung hình.
 *
 * `src/rules/bond.ts` đã có 48 unit test từ trước, nhưng suốt Giai đoạn 1 KHÔNG
 * dòng nào trong `src/game/` gọi tới nó: bắt được quái thì nó vào đội rồi nằm im.
 * Bộ này kiểm đúng phần nối đó — thứ mà unit test của rules không thể thấy.
 */
import { clearDialogue, readScene } from './smoke.mjs';

const bonds = (page) => page.evaluate(() => {
  const s = window.__game.scene.getScenes(true).find((x) => x.player);
  return {
    party: s.state.party.map((c) => ({ id: c.monsterId, bond: c.bond, floor: c.bondFloor })),
    ledger: { ...s.state.bondLedger },
  };
});

export async function run(h) {
  const scene = () => readScene(h.page);

  h.section('8. Gắn Bó nối vào vòng chơi');

  const start = await bonds(h.page);
  h.check('đang có đồng hành trong đội để đo', start.party.length === 1,
    JSON.stringify(start.party));

  // --- Hạ Elite (boss) = +5 ---
  await h.page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    s.pillars.forEach((p, i) => {
      for (let k = 0; k < 10; k += 1) p.hit(s.time.now + i * 20_000 + k * 500);
    });
  });
  await h.page.waitForTimeout(700);
  await clearDialogue(h);
  h.check('phá đủ 2 cột thì Lang Ám xuất hiện', (await scene())?.boss === true);

  // Boss có thanh máu riêng trên HUD; nếu nó spawn ngoài tầm nhìn thì người chơi
  // thấy thanh máu của một thứ không hiện diện — vừa khó hiểu vừa dễ ăn đòn oan.
  const bossView = await h.page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    const b = s.boss;
    if (!b) return null;
    const c = s.cameras.main;
    return {
      active: b.active,
      visible: b.visible,
      dx: Math.round(b.x - s.player.x),
      onScreen: b.x >= c.scrollX && b.x <= c.scrollX + c.width,
      camW: c.width,
    };
  });
  h.check('boss tồn tại và đang hiển thị', bossView?.active === true && bossView.visible === true,
    JSON.stringify(bossView));
  // Boss spawn ở cuối map (x=2560) còn cột ấn 2 ở x=1952 — kể cả chơi bình
  // thường, lúc phá cột xong boss vẫn ở ngoài màn hình. Luật đúng không phải
  // "boss phải ở trong tầm nhìn" mà là "thanh máu chỉ hiện khi boss nhìn thấy".
  const barHidden = await h.page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    return s.hud.bossVisible;
  });
  h.check('boss ở xa thì KHÔNG hiện thanh máu (tránh thanh máu của thứ vô hình)',
    barHidden === false,
    `boss cách ${bossView?.dx}px, camera rộng ${bossView?.camW}px, thanh máu hiện=${barHidden}`);

  const barShown = await h.page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    s.player.setPosition(s.boss.x - 40, s.boss.y);
    s.cameras.main.scrollX = s.boss.x - 240;
    s.tickBoss();
    return s.hud.bossVisible;
  });
  h.check('lại gần boss thì thanh máu HIỆN ra', barShown === true, `thanh máu hiện=${barShown}`);
  await h.shot('Lang Ám xuất hiện sau khi phá 2 Cột Phong Ấn');

  const beforeBoss = (await bonds(h.page)).party[0]?.bond ?? 0;
  await h.page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    for (let i = 0; i < 80 && s.boss; i += 1) s.boss.takeDamage(30, s.player.x);
  });
  await h.page.waitForTimeout(900);
  const afterBoss = (await bonds(h.page)).party[0]?.bond ?? 0;
  h.check('hạ Elite cộng +5 Gắn Bó (docs/02 §5.2)', afterBoss - beforeBoss === 5,
    `${beforeBoss} → ${afterBoss}`);

  // --- Cứu người = qua màn = +2 ---
  await clearDialogue(h);
  await h.page.waitForTimeout(600);
  const end = await scene();
  h.check('hạ boss thì cứu được người', end?.rescued === true);
  h.check('boss rơi nguyên liệu', (end?.inventory.manh_hoa ?? 0) > 0, JSON.stringify(end?.inventory));

  const afterClear = (await bonds(h.page)).party[0]?.bond ?? 0;
  h.check('qua màn cộng thêm +2 (tổng +7 cho cả hai sự kiện)', afterClear - beforeBoss === 7,
    `${beforeBoss} → ${afterClear}`);
  await h.shot('Màn 1 hoàn thành — đã cứu Hỏa Lang, Gắn Bó đã cộng');

  h.section('9. Gắn Bó — ca xấu');

  // --- Gục ngã trừ điểm, nhưng KHÔNG tụt dưới mốc đã đạt ---
  const ko = await h.page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    const before = s.state.party[0].bond;
    s.awardBond('knocked_out');
    return { before, after: s.state.party[0].bond };
  });
  h.check('gục ngã thì TRỪ 3 điểm', ko.before - ko.after === 3, `${ko.before} → ${ko.after}`);

  const floored = await h.page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    // Ép lên đúng mốc 30 (Quen Thuộc) rồi gục liên tục
    s.state = { ...s.state, party: [{ ...s.state.party[0], bond: 30, bondFloor: 30 }] };
    for (let i = 0; i < 5; i += 1) s.awardBond('knocked_out');
    return s.state.party[0].bond;
  });
  h.check('gục 5 lần liên tiếp KHÔNG kéo tụt dưới mốc đã đạt (luật phanh bondFloor)',
    floored === 30, `bond = ${floored}`);

  // --- Hạn ngạch cho ăn dùng chung, không farm được ---
  const feed = await h.page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    s.state = { ...s.state, bondLedger: {} };
    const b0 = s.state.party[0].bond;
    s.awardBond('fed_matching_food');
    const b1 = s.state.party[0].bond;
    s.awardBond('fed_matching_food');
    s.awardBond('fed_favourite_food');
    return { b0, b1, b2: s.state.party[0].bond, ledger: { ...s.state.bondLedger } };
  });
  h.check('cho ăn lần đầu cộng +8', feed.b1 - feed.b0 === 8, `${feed.b0} → ${feed.b1}`);
  h.check('cho ăn thêm KHÔNG cộng nữa — hạn ngạch dùng chung cả lượt',
    feed.b2 === feed.b1, `sau 2 lần nữa vẫn ${feed.b2}`);

  // --- Sổ hạn ngạch sống sót qua save/load ---
  const persisted = await h.page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    s.persist();
    const raw = JSON.parse(localStorage.getItem('ninja-school:save:v1'));
    return raw?.state?.bondLedger ?? null;
  });
  h.check('sổ hạn ngạch được GHI vào save', persisted !== null && 'fed_matching_food' in persisted,
    JSON.stringify(persisted));

  // --- Bản lưu CŨ (chưa có bondLedger) vẫn đọc được, không coi là hỏng ---
  const legacy = await h.page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('ninja-school:save:v1'));
    delete raw.state.bondLedger;
    localStorage.setItem('ninja-school:save:v1', JSON.stringify(raw));
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    s.scene.restart();
    return true;
  });
  await h.page.waitForTimeout(1800);
  await clearDialogue(h);
  const reloaded = await scene();
  h.check('bản lưu CŨ thiếu bondLedger vẫn nạp được, không mất tiến độ',
    legacy && reloaded !== null && reloaded.party === 1,
    `đội sau khi nạp lại: ${reloaded?.party}`);

  h.section('10. Độ mượt khung hình');

  const fps = await h.page.evaluate(
    () =>
      new Promise((resolve) => {
        const frames = [];
        let last = performance.now();
        let n = 0;
        const tick = (t) => {
          frames.push(t - last);
          last = t;
          n += 1;
          if (n < 180) requestAnimationFrame(tick);
          else {
            const sorted = [...frames].sort((a, b) => a - b);
            resolve({
              avg: frames.reduce((a, b) => a + b, 0) / frames.length,
              p95: sorted[Math.floor(sorted.length * 0.95)],
              worst: sorted.at(-1),
              janky: frames.filter((f) => f > 33).length,
              n: frames.length,
            });
          }
        };
        requestAnimationFrame(tick);
      }),
  );
  h.check('FPS trung bình ≥ 55', 1000 / fps.avg >= 55,
    `${(1000 / fps.avg).toFixed(1)} fps (${fps.avg.toFixed(1)} ms/khung)`);
  h.check('khung chậm nhất của 95% ≤ 20ms', fps.p95 <= 20, `p95 = ${fps.p95.toFixed(1)} ms`);
  h.check('không quá 3 khung giật (>33ms) trong 180 khung', fps.janky <= 3,
    `${fps.janky} khung giật, tệ nhất ${fps.worst.toFixed(1)} ms`);

  // Vẫn mượt khi đang có hiệu ứng: đỡ trúng gây hitstop + rung màn
  const fxFps = await h.page.evaluate(
    () =>
      new Promise((resolve) => {
        const s = window.__game.scene.getScenes(true).find((x) => x.player);
        const frames = [];
        let last = performance.now();
        let n = 0;
        const tick = (t) => {
          frames.push(t - last);
          last = t;
          if (n % 12 === 0) {
            s.player.tryParry();
            s.juice.popup(s.player.x, s.player.y - 16, 'PHẢN!', '#FFD75B');
            s.juice.damageNumber(s.player.x + 20, s.player.y - 10, 44, true);
          }
          n += 1;
          if (n < 150) requestAnimationFrame(tick);
          else resolve({ worst: Math.max(...frames), janky: frames.filter((f) => f > 40).length });
        };
        requestAnimationFrame(tick);
      }),
  );
  h.check('bật liên tục hiệu ứng phản đòn vẫn không giật', fxFps.janky <= 5,
    `${fxFps.janky} khung >40ms, tệ nhất ${fxFps.worst.toFixed(1)} ms`);
  await h.shot('Đang chồng hiệu ứng phản đòn — đo độ mượt');
}
