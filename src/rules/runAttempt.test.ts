import { describe, expect, it } from 'vitest';
import { createRng } from './rng';
import { createNewGame, nextRunAttempt, rngLabel, type GameState } from './progression';
import { SaveFileSchema } from './save';

const game = (): GameState => createNewGame(12_345);

describe('nextRunAttempt', () => {
  it('ván mới bắt đầu từ 0', () => {
    expect(game().runAttempt).toBe(0);
  });

  it('mỗi lần vào màn nhích đúng 1', () => {
    expect(nextRunAttempt(nextRunAttempt(game())).runAttempt).toBe(2);
  });

  it('không đụng tới state cũ — mọi thay đổi trả về object mới', () => {
    const before = game();
    nextRunAttempt(before);
    expect(before.runAttempt).toBe(0);
  });

  it('không đổi runSeed: hạt giống của ván là cố định, chỉ nhãn fork đổi', () => {
    expect(nextRunAttempt(game()).runSeed).toBe(game().runSeed);
  });
});

describe('rngLabel', () => {
  it('cùng map, khác lần vào → nhãn KHÁC', () => {
    const s = game();
    expect(rngLabel(s, 'map1_rung_tap_su')).not.toBe(
      rngLabel(nextRunAttempt(s), 'map1_rung_tap_su'),
    );
  });

  it('cùng lần vào, khác map → nhãn KHÁC', () => {
    const s = game();
    expect(rngLabel(s, 'map1_rung_tap_su')).not.toBe(rngLabel(s, 'map2_vach_da'));
  });

  it('cùng map, cùng lần vào → nhãn GIỐNG (tải lại save phải chơi tiếp được, không nhảy lung tung)', () => {
    const s = nextRunAttempt(game());
    expect(rngLabel(s, 'map1_rung_tap_su')).toBe(rngLabel(s, 'map1_rung_tap_su'));
  });
});

/** Đây mới là điều thật sự quan trọng: CHUỖI SỐ phải khác, không chỉ cái nhãn. */
describe('chuỗi ngẫu nhiên sau khi thử lại', () => {
  const rút = (s: GameState, n = 8): number[] => {
    const rng = createRng(s.runSeed).fork(rngLabel(s, 'map1_rung_tap_su'));
    return Array.from({ length: n }, () => rng.nextInt(10_000));
  };

  it('vào lại màn cho chuỗi KHÁC — chết rồi thử lại không lặp y hệt', () => {
    expect(rút(nextRunAttempt(game()))).not.toEqual(rút(game()));
  });

  it('ba lần vào liên tiếp cho ba chuỗi khác nhau đôi một', () => {
    const a = game(), b = nextRunAttempt(a), c = nextRunAttempt(b);
    const [x, y, z] = [rút(a), rút(b), rút(c)];
    expect(x).not.toEqual(y);
    expect(y).not.toEqual(z);
    expect(x).not.toEqual(z);
  });

  it('cùng một state cho chuỗi LẶP LẠI — RNG vẫn phải tất định', () => {
    const s = nextRunAttempt(game());
    expect(rút(s)).toEqual(rút(s));
  });
});

describe('bản lưu cũ chưa có runAttempt', () => {
  const cũ = (): Record<string, unknown> => {
    const { runAttempt: _bỏ, ...phần_còn_lại } = game();
    return { version: 1, savedAt: new Date(0).toISOString(), state: phần_còn_lại };
  };

  it('vẫn nạp được, không bị coi là save hỏng', () => {
    expect(SaveFileSchema.safeParse(cũ()).success).toBe(true);
  });

  it('thiếu trường thì coi như lần vào đầu tiên', () => {
    const r = SaveFileSchema.parse(cũ());
    expect(r.state.runAttempt).toBe(0);
  });

  it('giá trị rác cũng về 0 chứ không làm hỏng cả bản lưu', () => {
    const hỏng = { ...cũ(), state: { ...game(), runAttempt: 'ba lần' } };
    const r = SaveFileSchema.safeParse(hỏng);
    expect(r.success).toBe(true);
    expect(r.success && r.data.state.runAttempt).toBe(0);
  });

  it('giá trị âm cũng về 0', () => {
    const r = SaveFileSchema.parse({ ...cũ(), state: { ...game(), runAttempt: -5 } });
    expect(r.state.runAttempt).toBe(0);
  });
});
