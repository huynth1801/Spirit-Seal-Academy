/**
 * Bộ 7 — Cây kỹ năng (docs/02 §3).
 *
 * Chạy TRƯỚC bộ `progression` vì bộ đó restart cảnh ở cuối.
 */
import { clearDialogue } from './smoke.mjs';

export async function run(h) {
  const { page } = h;
  h.section('15. Cây kỹ năng');
  await clearDialogue(h);

  const cây = await page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    return {
      số_node: s.skillTree.byId.size,
      mảnh: s.skillTree.shardItem,
      bậc1: [...s.skillTree.byId.values()].filter((n) => n.tier === 1).length,
      sao: [...s.skillTree.byId.values()].filter((n) => n.starter).map((n) => n.id).sort(),
    };
  });
  h.check('dựng đủ 18 node từ data/skills.json', cây.số_node === 18, `thấy ${cây.số_node}`);
  h.check('9 node bậc 1 (3 nhánh × 3)', cây.bậc1 === 9, `thấy ${cây.bậc1}`);
  h.check('ba node ★ đúng là H1 / L1 / P1', JSON.stringify(cây.sao) === '["H1","L1","P1"]', JSON.stringify(cây.sao));
  h.check('Mảnh hệ trỏ đúng mã vật phẩm', cây.mảnh.thunder === 'manh_loi', JSON.stringify(cây.mảnh));

  // --- Mở nhánh thì node bậc 1 phải có NGAY, không đợi đổi map ---
  const mở = await page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    const trước = [...s.state.unlockedNodes];
    s.applyEvents(['unlock_skill_branch_thunder']);
    return { trước, sau: [...s.state.unlockedNodes].sort() };
  });
  h.check(
    'mở nhánh Lôi → cấp NGAY 3 node bậc 1, không bắt đổi map mới có',
    ['L1', 'L2', 'L3'].every((id) => mở.sau.includes(id)),
    `${JSON.stringify(mở.trước)} → ${JSON.stringify(mở.sau)}`,
  );
  h.check(
    'nhưng KHÔNG phát không node bậc 2',
    !mở.sau.includes('L6') && !mở.sau.includes('L4'),
    JSON.stringify(mở.sau),
  );

  // --- L6 Phong Ấn Thủ: node then chốt của build bắt quái ---
  // Quái `thường` luôn chạm trần 95% nên không lộ chênh lệch; mượn bộ chỉ số
  // của một con HIẾM. Ép RNG luôn hụt để toast lộ ra đúng tỉ lệ đã tính.
  const l6 = await page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    const e = [...s.liveEnemies()][0];
    const gốcMonster = e.monster;
    const gốcRng = s.rng;
    const gốcToast = s.hud.toast.bind(s.hud);
    const gốcNodes = [...s.state.unlockedNodes];
    const gốcVịTrí = { x: s.player.x, y: s.player.y };
    const miss = { nextUint32: () => 0xffffffff, nextInt: (m) => m - 1, fork: () => miss };
    s.rng = miss;
    const toasts = [];
    s.hud.toast = (m) => { toasts.push(m); };
    Object.defineProperty(e, 'monster', {
      value: s.content.monsterById.get('tinh_dien_linh'), configurable: true,
    });

    const đo = (nodes) => {
      s.state = { ...s.state, unlockedNodes: nodes,
        inventory: { ...s.state.inventory, ngoc_thuong: 99 } };
      e.hp = Math.max(1, Math.ceil(e.monster.maxHp * 0.1));
      e.stun(5000);
      s.player.setPosition(e.x, e.y);
      toasts.length = 0;
      s.tryThrowGem();
      const m = /\((\d+)%\)/.exec(toasts[toasts.length - 1] ?? '');
      return m ? Number(m[1]) : null;
    };

    const nềnTảng = gốcNodes.filter((n) => n !== 'L6');
    const không = đo(nềnTảng);
    const có = đo([...nềnTảng, 'L6']);

    // trả cảnh về nguyên trạng cho các bộ chạy sau
    Object.defineProperty(e, 'monster', { value: gốcMonster, configurable: true });
    s.rng = gốcRng;
    s.hud.toast = gốcToast;
    s.state = { ...s.state, unlockedNodes: gốcNodes };
    // Trả vị trí người chơi: dời tới chỗ quái có thể chạm vùng kích hoạt thoại
    // và để lại cảnh trong hàng đợi cho bộ chạy sau.
    s.player.setPosition(gốcVịTrí.x, gốcVịTrí.y);
    e.hp = gốcMonster.maxHp;
    return { không, có };
  });
  h.check(
    'L6 Phong Ấn Thủ NÂNG tỉ lệ bắt quái hiếm (trước đây ghim cứng false nên vô dụng)',
    l6.có !== null && l6.không !== null && l6.có > l6.không,
    `không L6: ${l6.không}% → có L6: ${l6.có}%`,
  );
  h.check(
    'mức nâng khớp tỉ số 3500bp/2000bp trong docs/02 §4.2 (≈ +12.5%)',
    l6.có !== null && Math.abs(l6.có / l6.không - 1.125) < 0.04,
    `tỉ số đo được ${(l6.có / l6.không).toFixed(3)}, mong đợi ≈1.125`,
  );
}
