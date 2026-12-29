import { describe, expect, it } from 'vitest';
import { createRng, rollBp , type Rng } from './rng';
import { BP } from './types';

describe('createRng', () => {
  it('cùng seed cho cùng chuỗi số — điều kiện để tái hiện được bug', () => {
    const a = createRng(12345);
    const b = createRng(12345);
    const seqA = Array.from({ length: 10 }, () => a.nextUint32());
    const seqB = Array.from({ length: 10 }, () => b.nextUint32());
    expect(seqA).toEqual(seqB);
  });

  it('seed khác cho chuỗi khác', () => {
    const a = Array.from({ length: 5 }, (() => { const r = createRng(1); return () => r.nextUint32(); })());
    const b = Array.from({ length: 5 }, (() => { const r = createRng(2); return () => r.nextUint32(); })());
    expect(a).not.toEqual(b);
  });

  it('trả về uint32 — luôn nguyên, không âm, dưới 2^32', () => {
    const rng = createRng(7);
    for (let i = 0; i < 200; i += 1) {
      const v = rng.nextUint32();
      expect(Number.isInteger(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(2 ** 32);
    }
  });

  it('fork cho nhánh độc lập, nhưng vẫn tất định theo nhãn', () => {
    const base = createRng(999);
    const x1 = base.fork('capture').nextUint32();
    const x2 = createRng(999).fork('capture').nextUint32();
    const y = createRng(999).fork('drops').nextUint32();
    expect(x1).toBe(x2);
    expect(x1).not.toBe(y);
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'từ chối seed không hữu hạn: %s',
    (seed) => {
      expect(() => createRng(seed)).toThrow(/seed phải là số hữu hạn/);
    },
  );
});

describe('nextInt', () => {
  it('luôn nằm trong [0, max)', () => {
    const rng = createRng(42);
    for (let i = 0; i < 500; i += 1) {
      const v = rng.nextInt(7);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(7);
    }
  });

  it('max = 1 thì luôn trả 0', () => {
    const rng = createRng(3);
    expect(Array.from({ length: 20 }, () => rng.nextInt(1))).toEqual(Array(20).fill(0));
  });

  it('phủ hết mọi giá trị trong khoảng nhỏ', () => {
    const rng = createRng(2024);
    const seen = new Set<number>();
    for (let i = 0; i < 400; i += 1) seen.add(rng.nextInt(6));
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it.each([0, -1, 2.5, Number.NaN])('từ chối maxExclusive không hợp lệ: %s', (max) => {
    const rng = createRng(1);
    expect(() => rng.nextInt(max)).toThrow(/maxExclusive phải là số nguyên trong \[1, 2\^32\]/);
  });

  it('từ chối maxExclusive vượt 2^32 — nếu không thì vòng rejection quay vô tận', () => {
    // Nguồn chỉ cho ra uint32, nên limit = 2^32 - (2^32 % max) = 0 khi max > 2^32:
    // mọi giá trị đều bị loại và hàm không bao giờ trả về.
    const rng = createRng(1);
    expect(() => rng.nextInt(0x1_0000_0001)).toThrow(/\[1, 2\^32\]/);
    expect(() => rng.nextInt(0x1_0000_0000)).not.toThrow(); // đúng 2^32 vẫn hợp lệ
  });

  it('nextInt không lệch theo modulo — 6 mặt chia đều trong sai số thống kê', () => {
    // Đây là thứ vòng rejection tồn tại để bảo đảm. Không chép lại vòng lặp vào
    // test (làm thế chỉ test chính bản sao của mình), mà đo TÍNH CHẤT nó tạo ra.
    const rng = createRng(20_241_229);
    const counts = [0, 0, 0, 0, 0, 0];
    const N = 60_000;
    for (let i = 0; i < N; i += 1) {
      const face = rng.nextInt(6);
      counts[face] = (counts[face] ?? 0) + 1;
    }

    const expected = N / 6;
    for (const [face, c] of counts.entries()) {
      // lệch quá 5% so với kỳ vọng là dấu hiệu modulo bias
      expect(Math.abs(c - expected) / expected, `mặt ${face}`).toBeLessThan(0.05);
    }
    expect(counts.reduce((a, b) => a + b, 0)).toBe(N);
  });
});

describe('rollBp', () => {
  it('rate 0 luôn trượt, không hề gọi tới RNG', () => {
    let calls = 0;
    const rng = { ...createRng(1), nextInt: (): number => { calls += 1; return 0; } };
    expect(rollBp(0, rng)).toBe(false);
    expect(calls).toBe(0);
  });

  it('rate đầy (BP) luôn trúng, không hề gọi tới RNG', () => {
    let calls = 0;
    const rng = { ...createRng(1), nextInt: (): number => { calls += 1; return BP - 1; } };
    expect(rollBp(BP, rng)).toBe(true);
    expect(calls).toBe(0);
  });

  it('trúng khi số gieo nhỏ hơn rate, trượt khi bằng rate (biên)', () => {
    const at = (value: number): Rng => ({ ...createRng(1), nextInt: (): number => value });
    expect(rollBp(5_000, at(4_999))).toBe(true);
    expect(rollBp(5_000, at(5_000))).toBe(false);
  });

  it('tần suất thực tế bám sát rate đặt ra', () => {
    const rng = createRng(20261228);
    let hits = 0;
    const trials = 20_000;
    for (let i = 0; i < trials; i += 1) if (rollBp(2_500, rng)) hits += 1;
    // 25% ± 1.5 điểm phần trăm — đủ rộng để không lung lay, đủ hẹp để bắt lỗi lệch hệ số
    expect(hits / trials).toBeGreaterThan(0.235);
    expect(hits / trials).toBeLessThan(0.265);
  });
});
