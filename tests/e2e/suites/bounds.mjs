/**
 * Bộ 5 — Mép bản đồ và rơi khỏi thế giới.
 *
 * Cả hai mục ở đây là CHỐT CHẶN CHO LỖI ĐÃ ĐO ĐƯỢC, không phải kiểm cho đủ:
 *
 *  - Quái không có `setCollideWorldBounds`, nên con nào lao quá mép trái là
 *    rơi mãi. Đo được nó ở x=-60, y=1147 trong khi bản đồ chỉ cao 320.
 *  - Biên thế giới chặn CẢ ĐÁY, nên rơi xuống vực chỉ là đứng trên một cái
 *    sàn vô hình ở mép dưới: không mất máu, không hồi sinh, và
 *    `checkFellOutOfWorld` thành mã chết vì y không bao giờ vượt nổi heightPx.
 *
 * Quan trọng với Giai đoạn 2: Map 2 là nhảy giữa các mái nhà, rơi chính là
 * cách thua chủ yếu. Đưa Map 2 lên trên một bộ xử-lý-rơi đã chết là hỏng màn.
 */
import { clearDialogue } from './smoke.mjs';

export async function run(h) {
  const { page } = h;
  h.section('13. Mép bản đồ và rơi khỏi thế giới');
  await clearDialogue(h);

  const r = await page.evaluate(async () => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    const H = s.level.heightPx;
    const out = { đáy_map: H };
    const chờ = (ms) => new Promise((done) => setTimeout(done, ms));

    const e = [...s.liveEnemies()].find((q) => q.body.allowGravity);
    if (!e) return { ...out, lỗi: 'không còn quái bộ nào sống' };
    e.think = () => {};                       // tắt hành vi để chỉ đo vật lý

    // (1) ép quái lao hết cỡ qua mép trái
    e.setPosition(5, 100);
    e.body.setVelocityX(-400);
    await chờ(1000);
    out.ép_qua_mép_trái = { x: Math.round(e.x), y: Math.round(e.y) };

    // (2) ném quái xuống dưới đáy bản đồ
    const chỗ_sinh = { x: e.spawnX, y: e.spawnY };
    e.setPosition(chỗ_sinh.x + 400, H + 200);
    await chờ(400);
    out.ném_xuống_đáy = { x: Math.round(e.x), lệch_chỗ_sinh: Math.round(Math.abs(e.x - chỗ_sinh.x)) };

    // (3) người chơi rơi xuống vực
    s.player.hp = 100;
    s.player.setPosition(s.player.x, H - 10);
    s.player.body.setVelocityY(500);
    await chờ(1400);
    out.rơi_vực = { hp: s.player.hp, y: Math.round(s.player.y) };

    // (4) người chơi ép qua mép trái
    s.player.setPosition(5, 100);
    s.player.body.setVelocityX(-400);
    await chờ(900);
    out.người_chơi_mép_trái = { x: Math.round(s.player.x) };
    return out;
  });

  h.check(
    'quái lao hết cỡ qua mép trái vẫn NẰM TRONG bản đồ, không rơi ra ngoài',
    r.ép_qua_mép_trái?.x >= 0 && r.ép_qua_mép_trái?.y < r.đáy_map,
    `x=${r.ép_qua_mép_trái?.x}, y=${r.ép_qua_mép_trái?.y} (đáy map ${r.đáy_map})` + (r.lỗi ?? ''),
  );
  h.check(
    'quái rơi khỏi thế giới thì ĐƯỢC ĐƯA VỀ chỗ sinh, không rơi mãi',
    r.ném_xuống_đáy?.lệch_chỗ_sinh <= 2,
    `lệch ${r.ném_xuống_đáy?.lệch_chỗ_sinh}px so với chỗ sinh`,
  );
  h.check(
    'người chơi rơi xuống vực thì MẤT MÁU (xử lý rơi còn sống, không phải mã chết)',
    r.rơi_vực?.hp < 100,
    `máu 100 → ${r.rơi_vực?.hp}`,
  );
  h.check(
    'rơi xong được hồi sinh về trong bản đồ',
    r.rơi_vực?.y < r.đáy_map,
    `y=${r.rơi_vực?.y} (đáy map ${r.đáy_map})`,
  );
  h.check(
    'người chơi cũng không lọt qua mép trái',
    r.người_chơi_mép_trái?.x >= 0,
    `x=${r.người_chơi_mép_trái?.x}`,
  );

  await h.shot('Sau khi kiểm mép bản đồ — người chơi và quái đều còn trong màn');
}
