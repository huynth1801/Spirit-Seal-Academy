import { describe, expect, it } from 'vitest';
import {
  applyBond,
  applyBondEvent,
  bondPerks,
  bondTierOf,
  BOND_EVENTS,
  BOND_MAX,
  EMPTY_LEDGER,
  tierFloor,
  type BondEventId,
} from './bond';
import type { Companion } from './types';

/** Oracle: bảng mốc Bond docs/02-gameplay.md §5 (0–29 / 30–69 / 70–119 / 120+). */
const companion = (over: Partial<Companion> = {}): Companion => ({
  instanceId: 'c1',
  monsterId: 'cuong_thu',
  nickname: null,
  element: 'none',
  level: 1,
  bond: 0,
  bondFloor: 0,
  ...over,
});

describe('bondTierOf', () => {
  it.each([
    [0, 'canh_giac'],
    [29, 'canh_giac'],
    [30, 'quen_thuoc'],
    [69, 'quen_thuoc'],
    [70, 'dong_dieu'],
    [119, 'dong_dieu'],
    [120, 'huyet_an'],
    [200, 'huyet_an'],
  ])('bond %i -> %s', (bond, tier) => {
    expect(bondTierOf(bond)).toBe(tier);
  });

  it('bond âm vẫn rơi về mốc thấp nhất, không văng lỗi', () => {
    expect(bondTierOf(-10)).toBe('canh_giac');
  });
});

describe('tierFloor', () => {
  it.each([
    [0, 0],
    [29, 0],
    [30, 30],
    [69, 30],
    [70, 70],
    [119, 70],
    [120, 120],
    [500, 120],
  ])('bond %i -> sàn %i', (bond, floor) => {
    expect(tierFloor(bond)).toBe(floor);
  });
});

describe('applyBond', () => {
  it('cộng điểm bình thường', () => {
    expect(applyBond(companion({ bond: 10 }), 5).bond).toBe(15);
  });

  it('nâng sàn khi vượt mốc mới', () => {
    const next = applyBond(companion({ bond: 29 }), 1);
    expect(next.bond).toBe(30);
    expect(next.bondFloor).toBe(30);
  });

  it('KHÔNG tụt xuống dưới mốc đã từng đạt — luật phanh docs/02 §5.2', () => {
    const veteran = companion({ bond: 72, bondFloor: 70 });
    const afterLoss = applyBond(veteran, -50);
    expect(afterLoss.bond).toBe(70);
    expect(afterLoss.bondFloor).toBe(70);
  });

  it('trừ nhiều lần liên tiếp vẫn dừng ở sàn, không âm dần', () => {
    let c = companion({ bond: 125, bondFloor: 120 });
    for (let i = 0; i < 10; i += 1) c = applyBond(c, -3);
    expect(c.bond).toBe(120);
  });

  it('chưa từng đạt mốc nào thì tụt được về 0 nhưng không âm', () => {
    expect(applyBond(companion({ bond: 5, bondFloor: 0 }), -99).bond).toBe(0);
  });

  it('kẹp trần ở BOND_MAX', () => {
    expect(applyBond(companion({ bond: 190 }), 999).bond).toBe(BOND_MAX);
  });

  it('delta = 0 không đổi gì', () => {
    const c = companion({ bond: 42, bondFloor: 30 });
    expect(applyBond(c, 0)).toEqual(c);
  });

  it('không mutate đối tượng gốc', () => {
    const c = companion({ bond: 10 });
    applyBond(c, 20);
    expect(c.bond).toBe(10);
  });

  it('giữ nguyên tên tự đặt và các field khác', () => {
    const c = companion({ bond: 10, nickname: 'Mập', level: 7, monsterId: 'truc_linh' });
    const next = applyBond(c, 5);
    expect(next.nickname).toBe('Mập');
    expect(next.level).toBe(7);
    expect(next.monsterId).toBe('truc_linh');
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY])('từ chối delta không hữu hạn: %s', (delta) => {
    expect(() => applyBond(companion(), delta)).toThrow(/delta phải là số hữu hạn/);
  });
});

describe('applyBondEvent', () => {
  it.each<[BondEventId, number]>([
    ['cleared_stage', 2],
    ['defeated_elite', 5],
    ['fed_matching_food', 8],
    ['fed_favourite_food', 15],
    ['saved_owner', 10],
    ['knocked_out', -3],
  ])('%s cộng %i điểm', (event, points) => {
    const start = companion({ bond: 50, bondFloor: 30 });
    const r = applyBondEvent(start, event, EMPTY_LEDGER);
    expect(r.applied).toBe(true);
    expect(r.companion.bond).toBe(50 + points);
  });

  it('cho ăn chỉ được 1 lần mỗi lượt chơi — lần hai bị chặn', () => {
    const first = applyBondEvent(companion({ bond: 10 }), 'fed_matching_food');
    expect(first.applied).toBe(true);
    const second = applyBondEvent(first.companion, 'fed_matching_food', first.ledger);
    expect(second.applied).toBe(false);
    expect(second.companion.bond).toBe(first.companion.bond);
  });

  it('hai loại món ăn DÙNG CHUNG quota — ăn món hợp hệ rồi thì món khoái khẩu bị chặn', () => {
    const first = applyBondEvent(companion({ bond: 10 }), 'fed_matching_food');
    const second = applyBondEvent(first.companion, 'fed_favourite_food', first.ledger);
    expect(second.applied).toBe(false);
    expect(second.companion.bond).toBe(18);
  });

  it('cứu chủ nhân được 2 lần mỗi lượt, lần thứ ba bị chặn', () => {
    let c = companion({ bond: 10 });
    let ledger = EMPTY_LEDGER;
    for (const expected of [true, true, false]) {
      const r = applyBondEvent(c, 'saved_owner', ledger);
      expect(r.applied).toBe(expected);
      c = r.companion;
      ledger = r.ledger;
    }
    expect(c.bond).toBe(30);
  });

  it('qua màn không có trần — lặp 50 lần vẫn cộng đủ', () => {
    let c = companion({ bond: 0 });
    let ledger = EMPTY_LEDGER;
    for (let i = 0; i < 50; i += 1) {
      const r = applyBondEvent(c, 'cleared_stage', ledger);
      c = r.companion;
      ledger = r.ledger;
    }
    expect(c.bond).toBe(100);
  });

  it('báo tierUp đúng mốc vừa đạt', () => {
    const r = applyBondEvent(companion({ bond: 28 }), 'cleared_stage');
    expect(r.tierUp).toBe('quen_thuoc');
  });

  it('không báo tierUp khi còn trong cùng mốc', () => {
    expect(applyBondEvent(companion({ bond: 10 }), 'cleared_stage').tierUp).toBeNull();
  });

  it('gục không làm tụt mốc nên không báo tierUp ngược', () => {
    const r = applyBondEvent(companion({ bond: 70, bondFloor: 70 }), 'knocked_out');
    expect(r.companion.bond).toBe(70);
    expect(r.tierUp).toBeNull();
  });

  it('ledger ghi nhận số lần dùng, không mutate ledger cũ', () => {
    const r = applyBondEvent(companion(), 'saved_owner', EMPTY_LEDGER);
    expect(r.ledger.saved_owner).toBe(1);
    expect(EMPTY_LEDGER.saved_owner).toBeUndefined();
  });

  it('mọi sự kiện khai báo đều có điểm và trần hợp lệ', () => {
    for (const [id, cfg] of Object.entries(BOND_EVENTS)) {
      expect(Number.isFinite(cfg.points), `${id}.points`).toBe(true);
      expect(cfg.perRunCap, `${id}.perRunCap`).toBeGreaterThan(0);
    }
  });
});

describe('bondPerks', () => {
  it('Cảnh Giác: 15% bỏ lệnh, chưa có nhặt đồ tự động', () => {
    expect(bondPerks(0)).toEqual({
      ignoreOrderChanceBp: 1_500,
      autoPickup: false,
      secondarySkillCooldownReductionBp: 0,
      resonanceStrike: false,
      healPerWave: false,
      stunImmunityPerBattle: 0,
    });
  });

  it('Quen Thuộc: mở nhặt đồ tự động + giảm 10% hồi chiêu phụ, hết bỏ lệnh', () => {
    const p = bondPerks(30);
    expect(p.autoPickup).toBe(true);
    expect(p.secondarySkillCooldownReductionBp).toBe(1_000);
    expect(p.ignoreOrderChanceBp).toBe(0);
    expect(p.resonanceStrike).toBe(false);
  });

  it('Đồng Điệu: mở Đòn Cộng Hưởng + hồi máu mỗi wave', () => {
    const p = bondPerks(70);
    expect(p.resonanceStrike).toBe(true);
    expect(p.healPerWave).toBe(true);
    expect(p.stunImmunityPerBattle).toBe(0);
  });

  it('Huyết Ấn: miễn 1 choáng mỗi trận cho chủ nhân', () => {
    expect(bondPerks(120).stunImmunityPerBattle).toBe(1);
  });

  it('quyền lợi chỉ tăng dần theo mốc, không mốc nào mất quyền của mốc dưới', () => {
    const tiers = [0, 30, 70, 120].map(bondPerks);
    for (let i = 1; i < tiers.length; i += 1) {
      expect(Number(tiers[i]!.autoPickup)).toBeGreaterThanOrEqual(Number(tiers[i - 1]!.autoPickup));
      expect(Number(tiers[i]!.resonanceStrike)).toBeGreaterThanOrEqual(Number(tiers[i - 1]!.resonanceStrike));
      expect(tiers[i]!.stunImmunityPerBattle).toBeGreaterThanOrEqual(tiers[i - 1]!.stunImmunityPerBattle);
    }
  });
});
