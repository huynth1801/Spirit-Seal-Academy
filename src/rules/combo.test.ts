import { describe, expect, it } from 'vitest';
import {
  damageOf,
  idleCombo,
  isActive,
  isFinisher,
  isLocked,
  isRecovering,
  stepCombo,
  type ComboConfig,
  type ComboResult,
  type ComboState,
} from './combo';

/**
 * Oracle: docs/02-gameplay.md §2.1 — ĐỌC TỪ TÀI LIỆU, không chép từ code.
 *
 *   Nhát 1 ──0.35s──▶ Nhát 2 ──0.35s──▶ Nhát 3 ──[khoá 0.5s]──▶
 *      12 dmg           14 dmg            22 dmg + đẩy lùi 24px
 *
 * Cấu hình thật trong `src/game/constants.ts` PHẢI khớp bảng này — có test
 * riêng ở cuối file kiểm đúng điều đó. (Trước đây file này ghi 8/8/14 và 400ms
 * là chép từ code: oracle giả, không bắt được lỗi nào.)
 */
const CFG: ComboConfig = {
  length: 3,
  activeMs: [140, 140, 200],
  windowMs: 350,
  recoveryMs: 500,
  damage: [12, 14, 22],
};

const press = (s: ComboState, now: number): ComboResult => stepCombo(s, { now, pressed: true }, CFG);
const idleAt = (s: ComboState, now: number): ComboResult => stepCombo(s, { now, pressed: false }, CFG);

describe('stepCombo — chuỗi 3 nhát', () => {
  it('bấm lần đầu vào nhát 1', () => {
    const r = press(idleCombo, 0);
    expect(r.started).toBe(1);
    expect(r.state.index).toBe(1);
  });

  it('nối được tới nhát 3 khi bấm trong cửa sổ', () => {
    let s = press(idleCombo, 0).state;          // nhát 1: active tới 140, nối tới 540
    let r = press(s, 200);
    expect(r.started).toBe(2);
    s = r.state;                                 // nhát 2: active tới 340, nối tới 740
    r = press(s, 400);
    expect(r.started).toBe(3);
    expect(isFinisher(r.state, CFG)).toBe(true);
  });

  it('sau nhát 3 là KHOÁ 0,5s — tham đòn thì bị phạt (docs/02 §2.1)', () => {
    let s = press(idleCombo, 0).state;
    s = press(s, 200).state;
    s = press(s, 400).state; // nhát 3: active tới 600, khoá tới 1100
    expect(s.index).toBe(3);

    // trong khoá: bấm không ăn
    expect(press(s, 700).started).toBeNull();
    expect(press(s, 1_099).started).toBeNull();
    expect(isRecovering(s, 700)).toBe(true);

    // hết khoá: bấm lại tính là nhát 1
    const r = press(s, 1_100);
    expect(r.started).toBe(1);
    expect(r.state.index).toBe(1);
  });

  it('khoá hồi chiêu cũng khoá di chuyển, dù hitbox đã tắt', () => {
    let s = press(idleCombo, 0).state;
    s = press(s, 200).state;
    s = press(s, 400).state;
    expect(isActive(s, 700)).toBe(false); // nhát đã hết hiệu lực
    expect(isLocked(s, 700)).toBe(true); // nhưng vẫn chưa cử động được
    expect(isLocked(s, 1_100)).toBe(false);
  });

  it('nhát 1 và 2 KHÔNG bị khoá hồi chiêu — chỉ nhát cuối mới phạt', () => {
    const one = press(idleCombo, 0).state;
    expect(one.recoverUntil).toBe(0);
    const two = press(one, 140).state;
    expect(two.recoverUntil).toBe(0);
    expect(isRecovering(two, 300)).toBe(false);
  });

  it('BỎ QUA nút bấm trong lúc nhát đang bay — bấm loạn không nhanh hơn bấm đúng nhịp', () => {
    const s = press(idleCombo, 0).state; // active tới 140
    const r = press(s, 100);
    expect(r.started).toBeNull();
    expect(r.state).toBe(s);
  });

  it('bấm ĐÚNG lúc nhát vừa hết hiệu lực thì nối được', () => {
    const s = press(idleCombo, 0).state;
    expect(press(s, 139).started).toBeNull();
    expect(press(s, 140).started).toBe(2);
  });

  it('quá cửa sổ nối thì chuỗi đứt, bấm lại tính là nhát 1', () => {
    // nhát 1: active 140ms, cửa sổ nối 350ms -> nối được tới 489, hết ở 490
    const s = press(idleCombo, 0).state;
    expect(press(s, 489).started).toBe(2);
    expect(press(s, 490).started).toBe(1);
  });

  it('không bấm và hết cửa sổ thì state tự reset về rỗng', () => {
    const s = press(idleCombo, 0).state;
    expect(idleAt(s, 300).state).toBe(s);
    expect(idleAt(s, 600).state).toEqual(idleCombo);
  });

  it('không bấm khi đang rỗng thì vẫn rỗng', () => {
    expect(idleAt(idleCombo, 1_000).state).toEqual(idleCombo);
  });

  it('không mutate state truyền vào', () => {
    const before = { ...idleCombo };
    press(idleCombo, 0);
    expect(idleCombo).toEqual(before);
  });
});

describe('isActive', () => {
  it('bật trong thời gian nhát có hiệu lực, tắt sau đó', () => {
    const s = press(idleCombo, 1_000).state;
    expect(isActive(s, 1_000)).toBe(true);
    expect(isActive(s, 1_139)).toBe(true);
    expect(isActive(s, 1_140)).toBe(false);
  });

  it('state rỗng thì luôn tắt', () => {
    expect(isActive(idleCombo, 0)).toBe(false);
  });
});

describe('damageOf', () => {
  it.each([
    [1, 12],
    [2, 14],
    [3, 22],
  ])('nhát %i gây %i sát thương', (index, dmg) => {
    expect(damageOf({ index, activeUntil: 0, chainUntil: 0, recoverUntil: 0 }, CFG)).toBe(dmg);
  });

  it('state rỗng thì 0 sát thương', () => {
    expect(damageOf(idleCombo, CFG)).toBe(0);
  });

  it('nhát 3 nặng hơn hẳn nhát 1 — cảm giác kết liễu', () => {
    const one = damageOf({ recoverUntil: 0, index: 1, activeUntil: 0, chainUntil: 0 }, CFG);
    const three = damageOf({ recoverUntil: 0, index: 3, activeUntil: 0, chainUntil: 0 }, CFG);
    expect(three).toBeGreaterThan(one);
  });

  it('thiếu khai báo sát thương thì ném lỗi rõ ràng', () => {
    const broken: ComboConfig = { ...CFG, damage: [12, 14], length: 3 };
    expect(() =>
      damageOf({ index: 3, activeUntil: 0, chainUntil: 0, recoverUntil: 0 }, broken),
    ).toThrow(/thiếu sát thương/);
  });
});

describe('ComboConfig hỏng', () => {
  it('length < 1 bị từ chối', () => {
    expect(() => press(idleCombo, 0)).not.toThrow();
    expect(() => stepCombo(idleCombo, { now: 0, pressed: true }, { ...CFG, length: 0 })).toThrow(/length phải >= 1/);
  });

  it('thiếu phần tử activeMs bị từ chối', () => {
    expect(() =>
      stepCombo(idleCombo, { now: 0, pressed: true }, { ...CFG, activeMs: [140] }),
    ).toThrow(/đủ 3 phần tử/);
  });

  it('thiếu phần tử damage bị từ chối', () => {
    expect(() =>
      stepCombo(idleCombo, { now: 0, pressed: true }, { ...CFG, damage: [12, 14] }),
    ).toThrow(/đủ 3 phần tử/);
  });

  it('recoveryMs âm bị từ chối', () => {
    expect(() =>
      stepCombo(idleCombo, { now: 0, pressed: true }, { ...CFG, recoveryMs: -1 }),
    ).toThrow(/recoveryMs phải >= 0/);
  });
});

describe('isFinisher', () => {
  it('chỉ đúng ở nhát cuối', () => {
    for (let i = 0; i <= 3; i += 1) {
      expect(
        isFinisher({ index: i, activeUntil: 0, chainUntil: 0, recoverUntil: 0 }, CFG),
        `nhát ${i}`,
      ).toBe(i === 3);
    }
  });
});

/**
 * Chốt chặn chống "oracle giả": file này lấy số từ docs/02-gameplay.md §2.1.
 * Nếu `src/game/constants.ts` lệch khỏi tài liệu, test dưới đây đỏ — thay vì
 * cả bộ test âm thầm chạy theo con số sai trong code.
 *
 * Đọc thẳng file tài liệu để không ai sửa code rồi quên sửa tài liệu.
 */
describe('hằng số trong code khớp tài liệu thiết kế', () => {
  it('docs/02 §2.1 ghi đúng 12 / 14 / 22 và khoá 0.5s', async () => {
    const { readFile } = await import('node:fs/promises');
    const doc = await readFile(new URL('../../docs/02-gameplay.md', import.meta.url), 'utf8');
    const block = doc.slice(doc.indexOf('### 2.1'), doc.indexOf('### 2.2'));

    expect(block).toContain('12 dmg');
    expect(block).toContain('14 dmg');
    expect(block).toContain('22 dmg');
    expect(block).toContain('0.35s');
    expect(block).toContain('khoá 0.5s');
  });

  it('COMBO trong constants.ts khớp bảng tài liệu', async () => {
    const { COMBO } = await import('../game/constants');
    expect(COMBO.damage).toEqual([12, 14, 22]);
    expect(COMBO.windowMs).toBe(350);
    expect(COMBO.recoveryMs).toBe(500);
    expect(COMBO.finisherKnockbackPx).toBe(24);
  });
});
