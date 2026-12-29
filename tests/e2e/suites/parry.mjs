/**
 * Bộ 2 — Hỏa Phản (docs/02 §3.1 node H1), chạy trong game thật.
 *
 * Không chỉ kiểm ca thuận. Phần lớn mục ở đây là CA XẤU: bấm sớm, bấm muộn,
 * bấm loạn, bấm lúc hồi chiêu, đỡ đòn thứ hai bằng một lần bấm, và đỡ... trọng lực.
 * Một cơ chế "đúng nhịp" mà ca xấu không bị phạt thì chẳng có nhịp nào cả.
 */
import { clearDialogue, readScene } from './smoke.mjs';

/** Dựng sẵn một con quái đứng im sát người chơi, và bắc cầu đo đòn của nó. */
const rigDummy = (page, damage) =>
  page.evaluate((dmg) => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    const e = [...s.liveEnemies()][0];
    e.think = () => {};
    e.hp = e.monster.maxHp;
    // Ghim quái sát người chơi thì sát thương CHẠM nổ liên tục, giữ i-frame gần
    // như vĩnh viễn và nuốt mất cú đánh đo. Tắt sát thương chạm để chỉ còn đúng
    // đòn `__strike()` do bài kiểm soát.
    e.contactDamage = 0;
    s.touchEnemy = () => {};
    window.__dummy = e;
    window.__log = { reflected: [], hpBefore: s.player.hp };

    // Giữ quái dính sát người chơi để đòn chạm luôn sẵn sàng.
    const step = s.sys.sceneUpdate;
    s.sys.sceneUpdate = function (t, d) {
      e.setPosition(s.player.x + 13, s.player.y);
      step.call(this, t, d);
    };

    // Bắc cầu: ghi lại mọi lần quái ăn sát thương phản.
    const realTake = e.takeDamage.bind(e);
    e.takeDamage = (a, f) => {
      const r = realTake(a, f);
      if (r > 0) window.__log.reflected.push({ raw: a, dealt: r });
      return r;
    };

    /** Bắn MỘT đòn vào người chơi, chỉ qua lớp Player — để soi LUẬT đỡ. */
    window.__strike = () => {
      // Dọn i-frame còn sót của đòn trước: bài này đo LUẬT ĐỠ, không đo bất tử.
      s.player.invulnerableUntil = 0;
      const before = s.player.hp;
      const hit = s.player.takeAttack(dmg, e.x);
      return { ...hit, hpBefore: before, hpAfter: s.player.hp };
    };

    /**
     * Bắn một đòn qua ĐÚNG đường scene dùng thật (`resolvePlayerHit`), để kiểm
     * cả khâu trả sát thương ngược về quái — khâu mà `takeAttack` không chạm tới.
     */
    window.__strikeViaScene = () => {
      s.player.invulnerableUntil = 0;
      window.__log.reflected.length = 0;
      const hpBefore = s.player.hp;
      const enemyHpBefore = e.hp;
      s.resolvePlayerHit(e, dmg, 'medium');
      return {
        hpBefore,
        hpAfter: s.player.hp,
        enemyHpBefore,
        enemyHpAfter: e.hp,
        reflected: [...window.__log.reflected],
      };
    };
    return { enemyDef: e.monster.def, playerHp: s.player.hp };
  }, damage);

const strike = (page) => page.evaluate(() => window.__strike());
const parryState = (page) =>
  page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    return { guarding: s.player.isGuarding, busy: s.player.isParryBusy, hp: s.player.hp };
  });

export async function run(h) {
  const scene = () => readScene(h.page);

  h.section('6. Hỏa Phản — ca thuận');

  const rig = await rigDummy(h.page, 22); // 22 = sát thương nhát vuốt Lang Ám
  h.check('dựng được bối cảnh đo đòn', rig.playerHp > 0, `máu ${rig.playerHp}, giáp quái ${rig.enemyDef}`);

  await h.page.waitForTimeout(700);
  await h.page.keyboard.down('h');
  await h.page.waitForTimeout(40); // trong cửa sổ 180ms
  const parried = await strike(h.page);
  await h.page.keyboard.up('h');

  h.check('đỡ đúng nhịp thì KHÔNG mất máu', parried.parried && parried.hpAfter === parried.hpBefore,
    `parried=${parried.parried}, máu ${parried.hpBefore}→${parried.hpAfter}`);
  h.check('phản lại GẤP ĐÔI đòn vừa đỡ (22 → 44)', parried.reflected === 44,
    `phản ${parried.reflected}`);

  // Đi qua đúng đường scene dùng thật, để kiểm khâu trả đòn về cho quái.
  await h.page.waitForTimeout(900);
  await h.page.keyboard.down('h');
  await h.page.waitForTimeout(40);
  const viaScene = await h.page.evaluate(() => window.__strikeViaScene());
  await h.page.keyboard.up('h');

  const last = viaScene.reflected.at(-1);
  h.check('đòn phản THẬT SỰ bay về quái qua đường scene dùng',
    viaScene.enemyHpAfter < viaScene.enemyHpBefore,
    `máu quái ${viaScene.enemyHpBefore} → ${viaScene.enemyHpAfter}`);
  h.check('sát thương phản ĐI QUA giáp quái như mọi đòn khác',
    last?.raw === 44 && last.dealt < 44,
    `gửi ${last?.raw} → quái ăn ${last?.dealt} (giáp ${rig.enemyDef})`);
  h.check('đỡ qua đường scene cũng không mất máu', viaScene.hpAfter === viaScene.hpBefore,
    `máu ${viaScene.hpBefore} → ${viaScene.hpAfter}`);
  h.section('7. Hỏa Phản — ca xấu (đây mới là phần quan trọng)');

  // --- Bấm MUỘN: đòn tới sau khi cửa sổ 180ms đã đóng ---
  await h.page.waitForTimeout(900);
  await h.page.keyboard.down('h');
  await h.page.waitForTimeout(260); // cửa sổ đã đóng từ 180ms
  const late = await strike(h.page);
  await h.page.keyboard.up('h');
  h.check('bấm MUỘN (đòn tới sau 260ms) thì KHÔNG đỡ được',
    !late.parried && late.hpAfter < late.hpBefore,
    `parried=${late.parried}, máu ${late.hpBefore}→${late.hpAfter}`);
  h.check('bấm muộn thì ăn ĐỦ sát thương, không giảm', late.hpBefore - late.hpAfter === 22,
    `mất ${late.hpBefore - late.hpAfter} máu`);

  // --- Bấm lúc đang HỒI CHIÊU ---
  await h.page.waitForTimeout(120);
  await h.tap('h', 60, 40);
  const cooling = await parryState(h.page);
  h.check('bấm lại ngay khi chưa hồi chiêu thì KHÔNG mở được cửa sổ đỡ', !cooling.guarding,
    `guarding=${cooling.guarding}`);

  // --- MỘT lần bấm chỉ đỡ MỘT đòn ---
  await h.page.waitForTimeout(1200);
  await h.page.keyboard.down('h');
  await h.page.waitForTimeout(30);
  const first = await strike(h.page);
  const second = await strike(h.page);
  await h.page.keyboard.up('h');
  h.check('một lần bấm: đòn ĐẦU được đỡ', first.parried);
  h.check('một lần bấm: đòn THỨ HAI không được đỡ nữa',
    !second.parried, `parried=${second.parried}`);

  // --- Bấm loạn: giữ H liên tục KHÔNG phải chiến thuật tối ưu ---
  //
  // Luật (src/rules/parry.ts): cửa sổ đỡ 180ms, hồi chiêu 600ms TÍNH TỪ LÚC BẤM,
  // và `canParry` từ chối mọi lần bấm trong hồi chiêu. Hệ quả: sau MỘT lần bấm
  // được, không cú bấm nào mở lại được cửa sổ trước mốc 600ms — bấm loạn chỉ che
  // được 180/600 quãng thời gian, phần còn lại là hở.
  //
  // Bản cũ bấm bằng bàn phím Playwright rồi đánh NGAY. Độ trễ bàn phím thay đổi
  // theo tải máy, nên có lúc đòn rơi đúng vào cửa sổ 180ms hợp lệ — đỡ được là
  // ĐÚNG LUẬT, nhưng bài kiểm lại báo hỏng. Đo thật: hỏng 1 trên 4 lượt chạy.
  // Nay điều khiển mốc thời gian ngay trong trang và đánh ở thời điểm mà luật
  // BẢO ĐẢM là đang hở, nên kết quả không còn phụ thuộc tải máy.
  await h.page.waitForTimeout(1200);
  const spam = await h.page.evaluate(async () => {
    const nghỉ = (ms) => new Promise((r) => setTimeout(r, ms));
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    s.player.hp = 100;
    const trước = s.player.hp;
    for (let i = 0; i < 8; i += 1) {   // bấm loạn ~280ms; chỉ lần ĐẦU được nhận
      s.player.tryParry();
      await nghỉ(35);
    }
    await nghỉ(60);                    // ~340ms từ lần bấm đầu:
                                       //   cửa sổ đóng ở 180, hồi chiêu mở ở 600
                                       //   → hở chắc chắn, dư 160ms mỗi bên
    return { trước, đang_đỡ: s.player.isGuarding, ...window.__strike() };
  });
  h.check('bấm loạn không mở lại được cửa sổ đỡ trong lúc hồi chiêu',
    spam.đang_đỡ === false, `đang đỡ = ${spam.đang_đỡ}`);
  h.check('nên đòn tới lúc đó VẪN TRÚNG — bấm loạn không phải chiến thuật tối ưu',
    !spam.parried, `parried=${spam.parried}`);
  h.check('và vẫn mất máu, không có bất tử miễn phí', spam.hpAfter < spam.trước,
    `máu ${spam.trước} → ${spam.hpAfter}`);

  // --- Đỡ KHÔNG chặn được sát thương môi trường ---
  await h.page.waitForTimeout(1200);
  const fall = await h.page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    s.player.hp = 100;
    s.player.invulnerableUntil = 0;
    s.player.tryParry();                   // đang giơ đỡ
    const before = s.player.hp;
    s.player.takeDamage(12, s.player.x);   // rơi hố đi lối khác
    return { before, after: s.player.hp, guarding: s.player.isGuarding };
  });
  h.check('đang đỡ vẫn KHÔNG chặn được sát thương rơi hố (không ai đỡ được trọng lực)',
    fall.after === fall.before - 12, `máu ${fall.before} → ${fall.after}`);

  // --- Đang đỡ thì không di chuyển được ---
  await h.page.waitForTimeout(1200);
  const move = await h.page.evaluate(async () => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    s.player.tryParry();
    const x0 = s.player.x;
    await new Promise((r) => setTimeout(r, 120));
    return { x0: Math.round(x0), busy: s.player.isParryBusy };
  });
  await h.page.keyboard.down('ArrowRight');
  await h.page.waitForTimeout(120);
  const xDuring = (await scene())?.x;
  await h.page.keyboard.up('ArrowRight');
  h.check('đang đỡ thì KHÔNG chạy được (đỡ ≠ né)', Math.abs(xDuring - move.x0) <= 2,
    `x ${move.x0} → ${xDuring}`);

  // --- Hết phạt thì đi lại bình thường ---
  await h.page.waitForTimeout(800);
  await h.page.keyboard.down('ArrowRight');
  await h.page.waitForTimeout(260);
  const xAfter = (await scene())?.x;
  await h.page.keyboard.up('ArrowRight');
  h.check('hết khoá thì chạy lại được bình thường', xAfter > move.x0 + 8,
    `x ${move.x0} → ${xAfter}`);

  h.section('7b. Ảnh minh hoạ Hỏa Phản');
  // Đặt lại trạng thái SẠCH: các phép đo ở trên đã đánh nhân vật gần chết, và
  // ảnh minh hoạ không được phép ảnh hưởng ngược lại bất kỳ phép đo nào.
  await h.page.evaluate(() => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    s.player.hp = 100;
    s.player.invulnerableUntil = 0;
    s.player.setPosition(200, 196);
    window.__dummy.hp = window.__dummy.monster.maxHp;
    window.__dummy.setPosition(226, 200);
  });
  await h.page.waitForTimeout(500);
  // Dời nhân vật có thể vượt qua mốc kích hoạt thoại — dọn trước khi chụp.
  await clearDialogue(h);
  await h.page.waitForTimeout(200);

  await h.freezeShot('Đang giơ đỡ — cung chắn xanh hướng về phía địch', () => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    s.player.parry = { windowUntil: 0, lockUntil: 0, readyAt: 0, consumed: false };
    s.player.tryParry();
  });

  await h.freezeShot('Đỡ trúng — cung vàng, chữ PHẢN!, và sát thương dội lại quái', () => {
    const s = window.__game.scene.getScenes(true).find((x) => x.player);
    s.player.parry = { windowUntil: 0, lockUntil: 0, readyAt: 0, consumed: false };
    s.player.invulnerableUntil = 0;
    s.player.tryParry();
    s.resolvePlayerHit(window.__dummy, 22, 'medium');
  });

  const shotHp = await h.page.evaluate(
    () => window.__game.scene.getScenes(true).find((x) => x.player).player.hp,
  );
  h.check('khối chụp ảnh không làm hỏng trạng thái (vẫn đầy máu)', shotHp === 100, `máu ${shotHp}`);
}
