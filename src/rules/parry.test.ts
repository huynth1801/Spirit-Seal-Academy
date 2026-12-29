import { describe, expect, it } from 'vitest';
import {
  COOLDOWN_MS,
  PARRY_REFLECT_BP,
  PARRY_WINDOW_MS,
  WHIFF_LOCK_MS,
  canParry,
  idleParry,
  isBusy,
  isGuarding,
  isWhiffLocked,
  pressParry,
  resolveIncoming,
  type ParryState,
} from './parry';

/**
 * Oracle lấy từ docs/02-gameplay.md §3.1 (node H1) và lời thoại của Hỏa Lang,
 * KHÔNG chép từ code: cửa sổ 0,18s, trả lại GẤP ĐÔI sát thương đã đỡ.
 */
const guardAt = (now: number): ParryState => pressParry(idleParry, now).state;

describe('hằng số khớp đặc tả', () => {
  it('bảng chi tiết trong docs/02 khớp hằng số khoá hụt và hồi chiêu', async () => {
    const { readFile } = await import('node:fs/promises');
    const doc = await readFile(new URL('../../docs/02-gameplay.md', import.meta.url), 'utf8');
    expect(doc).toContain(`\`${String(WHIFF_LOCK_MS / 1_000)}s\``);
    expect(doc).toContain(`\`${String(COOLDOWN_MS / 1_000)}s\``);
  });

  it('cửa sổ đỡ đúng 0,18s như docs/02 §3.1', () => {
    expect(PARRY_WINDOW_MS).toBe(180);
  });

  it('phản lại 200% = gấp đôi', () => {
    expect(PARRY_REFLECT_BP).toBe(20_000);
  });

  it('docs/02 §3.1 vẫn ghi đúng con số 0.18s và 200%', async () => {
    const { readFile } = await import('node:fs/promises');
    const doc = await readFile(new URL('../../docs/02-gameplay.md', import.meta.url), 'utf8');
    // Khoá vào ĐÚNG dòng node H1, không phải mọi dòng có chữ "Hỏa Phản"
    // (bảng điều khiển cũng nhắc tên chiêu này).
    const row = doc.split('\n').find((l) => l.startsWith('| H1'));
    expect(row, 'không tìm thấy dòng node H1 trong docs/02').toBeDefined();
    expect(row).toContain('Hỏa Phản');
    expect(row).toContain('0.18s');
    expect(row).toContain('200%');
  });
});

describe('pressParry', () => {
  it('bấm lần đầu mở được cửa sổ đỡ', () => {
    const r = pressParry(idleParry, 1_000);
    expect(r.started).toBe(true);
    expect(isGuarding(r.state, 1_000)).toBe(true);
  });

  it('cửa sổ đóng đúng sau 180ms', () => {
    const s = guardAt(1_000);
    expect(isGuarding(s, 1_179)).toBe(true);
    expect(isGuarding(s, 1_180)).toBe(false);
  });

  it('bấm lại trong lúc đang giơ đỡ thì không ăn', () => {
    const s = guardAt(1_000);
    const r = pressParry(s, 1_050);
    expect(r.started).toBe(false);
    expect(r.state).toBe(s);
  });

  it('bấm lại khi chưa hồi chiêu thì không ăn', () => {
    const s = guardAt(1_000); // hồi chiêu tới 1600
    expect(pressParry(s, 1_599).started).toBe(false);
    expect(pressParry(s, 1_600).started).toBe(true);
  });

  it('bấm hụt bị khoá — bấm loạn KHÔNG phải chiến thuật tối ưu', () => {
    const s = guardAt(1_000);
    // cửa sổ đóng ở 1180, khoá tới 1180 + 260 = 1440
    expect(isWhiffLocked(s, 1_200)).toBe(true);
    expect(isWhiffLocked(s, 1_439)).toBe(true);
    expect(isWhiffLocked(s, 1_440)).toBe(false);
  });

  it('bấm hụt rồi lỡ tay bấm thêm KHÔNG kéo dài hình phạt', () => {
    const s = guardAt(1_000);
    const again = pressParry(s, 1_300); // đang trong khoá
    expect(again.started).toBe(false);
    expect(again.state.lockUntil).toBe(s.lockUntil);
  });

  it('isBusy gồm cả lúc giơ đỡ lẫn lúc chịu phạt', () => {
    const s = guardAt(1_000);
    expect(isBusy(s, 1_100)).toBe(true); // đang giơ
    expect(isBusy(s, 1_300)).toBe(true); // đang bị khoá
    expect(isBusy(s, 1_440)).toBe(false);
  });

  it('canParry đúng ở mọi mốc của một chu kỳ', () => {
    const s = guardAt(1_000);
    expect(canParry(s, 1_100)).toBe(false); // đang giơ
    expect(canParry(s, 1_300)).toBe(false); // đang khoá
    expect(canParry(s, 1_500)).toBe(false); // hết khoá nhưng chưa hồi chiêu
    expect(canParry(s, 1_600)).toBe(true);
  });

  it('trạng thái rỗng thì đỡ được ngay', () => {
    expect(canParry(idleParry, 0)).toBe(true);
  });
});

describe('resolveIncoming — đỡ trúng', () => {
  it('đỡ đúng nhịp: không mất máu, trả lại GẤP ĐÔI', () => {
    const s = guardAt(1_000);
    const r = resolveIncoming(s, { now: 1_100, damage: 22 }); // nhát vuốt Lang Ám
    expect(r.parried).toBe(true);
    expect(r.damageTaken).toBe(0);
    expect(r.reflected).toBe(44); // 22 × 2, tính tay từ "trả lại gấp đôi"
  });

  it('đỡ ở frame cuối cùng của cửa sổ vẫn tính', () => {
    const s = guardAt(1_000);
    expect(resolveIncoming(s, { now: 1_179, damage: 10 }).parried).toBe(true);
  });

  it('trễ 1ms là trượt — cửa sổ phải THẬT sự chặt', () => {
    const s = guardAt(1_000);
    const r = resolveIncoming(s, { now: 1_180, damage: 10 });
    expect(r.parried).toBe(false);
    expect(r.damageTaken).toBe(10);
    expect(r.reflected).toBe(0);
  });

  it('bấm sớm quá cũng trượt', () => {
    const s = guardAt(1_000);
    // đòn tới lúc 1500, lúc đó cửa sổ đã đóng từ lâu
    expect(resolveIncoming(s, { now: 1_500, damage: 10 }).parried).toBe(false);
  });

  it('MỘT lần bấm chỉ đỡ được MỘT đòn', () => {
    const s = guardAt(1_000);
    const first = resolveIncoming(s, { now: 1_050, damage: 22 });
    expect(first.parried).toBe(true);

    const second = resolveIncoming(first.state, { now: 1_100, damage: 22 });
    expect(second.parried).toBe(false);
    expect(second.damageTaken).toBe(22);
  });

  it('đỡ trúng thì gỡ luôn hình phạt bấm hụt', () => {
    const s = guardAt(1_000);
    const r = resolveIncoming(s, { now: 1_050, damage: 8 });
    expect(isWhiffLocked(r.state, 1_300)).toBe(false);
  });

  it('không đỡ thì trạng thái giữ nguyên, không tự nhiên bị khoá thêm', () => {
    const r = resolveIncoming(idleParry, { now: 500, damage: 7 });
    expect(r.state).toBe(idleParry);
    expect(r.damageTaken).toBe(7);
  });
});

describe('resolveIncoming — biên và đầu vào xấu', () => {
  it('đòn 0 sát thương: đỡ được nhưng phản tối thiểu 1', () => {
    const s = guardAt(1_000);
    const r = resolveIncoming(s, { now: 1_050, damage: 0 });
    expect(r.parried).toBe(true);
    expect(r.reflected).toBe(1);
  });

  it('đòn 1 sát thương phản lại 2', () => {
    const s = guardAt(1_000);
    expect(resolveIncoming(s, { now: 1_050, damage: 1 }).reflected).toBe(2);
  });

  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY])(
    'từ chối damage không hợp lệ: %s',
    (damage) => {
      const s = guardAt(1_000);
      expect(() => resolveIncoming(s, { now: 1_050, damage })).toThrow(/damage phải >= 0/);
    },
  );

  it('phản lại luôn là số nguyên', () => {
    const s = guardAt(1_000);
    for (const damage of [3, 7, 11, 22, 37]) {
      const r = resolveIncoming(guardAt(1_000), { now: 1_050, damage });
      expect(Number.isInteger(r.reflected), `damage ${damage}`).toBe(true);
    }
    expect(s).toBeDefined();
  });
});

describe('chu kỳ đầy đủ — đỡ hụt rồi đỡ trúng', () => {
  it('hụt lần 1, chờ hết hồi chiêu, đỡ trúng lần 2', () => {
    let s = pressParry(idleParry, 0).state;
    expect(resolveIncoming(s, { now: 300, damage: 22 }).damageTaken).toBe(22); // hụt, ăn đủ

    expect(pressParry(s, 300).started).toBe(false); // còn khoá
    s = pressParry(s, COOLDOWN_MS).state; // 600: bấm lại được
    expect(isGuarding(s, 600)).toBe(true);

    const r = resolveIncoming(s, { now: 700, damage: 22 });
    expect(r.parried).toBe(true);
    expect(r.reflected).toBe(44);
  });

  it('hằng số khoá hụt và hồi chiêu không chồng lấn vô lý', () => {
    // hết khoá hụt phải tới TRƯỚC khi hết hồi chiêu, nếu không hồi chiêu vô nghĩa
    expect(PARRY_WINDOW_MS + WHIFF_LOCK_MS).toBeLessThan(COOLDOWN_MS);
  });
});
