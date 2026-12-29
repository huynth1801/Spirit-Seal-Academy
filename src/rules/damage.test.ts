import { describe, expect, it } from 'vitest';
import { BP_ONE, armorFactorBp, resolveDamage } from './damage';

/**
 * Oracle: đặc tả "giáp theo tỉ lệ" = sát thương còn lại 100/(100+def).
 * Các giá trị kỳ vọng dưới đây tính TAY từ đặc tả đó, không chép từ hàm.
 */
describe('armorFactorBp', () => {
  it('def 0 thì ăn trọn sát thương', () => {
    expect(armorFactorBp(0)).toBe(BP_ONE);
  });

  it('def 100 thì chỉ còn một nửa', () => {
    // 100/(100+100) = 1/2 -> 5000 phần vạn
    expect(armorFactorBp(100)).toBe(5_000);
  });

  it('def 25 thì còn 80%', () => {
    // 100/125 = 0.8 -> 8000
    expect(armorFactorBp(25)).toBe(8_000);
  });

  it('def âm bị kẹp về 0, không thành thưởng sát thương', () => {
    expect(armorFactorBp(-50)).toBe(BP_ONE);
  });

  it('giáp càng cao hệ số càng giảm, không bao giờ tăng', () => {
    const factors = [0, 4, 6, 12, 14, 40, 200].map(armorFactorBp);
    for (let i = 1; i < factors.length; i += 1) {
      expect(factors[i]!).toBeLessThan(factors[i - 1]!);
    }
  });

  it('không bao giờ xuống 0 dù giáp cực lớn', () => {
    expect(armorFactorBp(1_000_000)).toBeGreaterThan(0);
  });

  it('ném lỗi khi def không hữu hạn', () => {
    expect(() => armorFactorBp(Number.NaN)).toThrow(/hữu hạn/);
    expect(() => armorFactorBp(Number.POSITIVE_INFINITY)).toThrow(/hữu hạn/);
  });
});

describe('resolveDamage', () => {
  it('def 0 thì ăn đúng sát thương gốc', () => {
    expect(resolveDamage({ amount: 14, def: 0 })).toBe(14);
  });

  it('def 100 ăn một nửa (làm tròn xuống)', () => {
    // 14 * 0.5 = 7
    expect(resolveDamage({ amount: 14, def: 100 })).toBe(7);
    // 15 * 0.5 = 7.5 -> 7
    expect(resolveDamage({ amount: 15, def: 100 })).toBe(7);
  });

  it('amount 0 hoặc âm không gây sát thương', () => {
    expect(resolveDamage({ amount: 0, def: 4 })).toBe(0);
    expect(resolveDamage({ amount: -5, def: 4 })).toBe(0);
  });

  it('luôn ăn tối thiểu 1 khi đòn có sát thương gốc dương', () => {
    expect(resolveDamage({ amount: 1, def: 9_999 })).toBe(1);
  });

  it('nhát mạnh vẫn hơn nhát yếu kể cả khi giáp cao — khác hẳn trừ thẳng', () => {
    const def = 14;
    const nhatYeu = resolveDamage({ amount: 8, def });
    const nhatManh = resolveDamage({ amount: 14, def });
    expect(nhatManh).toBeGreaterThan(nhatYeu);
  });

  it('hệ số thưởng nhân TRƯỚC giáp nên thật sự làm tăng sát thương', () => {
    const def = 14; // Lang Ám
    const thuong = resolveDamage({ amount: 14, def, multiplierBp: 16_000 });
    const thuong1 = resolveDamage({ amount: 14, def });
    expect(thuong).toBeGreaterThan(thuong1);
    // 14 * 1.6 = 22.4 ; 22.4 * 100/114 = 19.6 -> 19
    expect(thuong).toBe(19);
  });

  it('multiplierBp = 10000 giống hệt không truyền', () => {
    expect(resolveDamage({ amount: 14, def: 12, multiplierBp: BP_ONE })).toBe(
      resolveDamage({ amount: 14, def: 12 }),
    );
  });

  it('multiplierBp = 0 vẫn ăn sàn 1, không về 0', () => {
    expect(resolveDamage({ amount: 14, def: 0, multiplierBp: 0 })).toBe(1);
  });

  it('một chuỗi combo 8/8/14 hạ quái thường trong vài chuỗi, không phải hàng trăm', () => {
    const def = 4; // Cuồng Thử
    const chuoi = [8, 8, 14].reduce((sum, x) => sum + resolveDamage({ amount: x, def }), 0);
    expect(chuoi).toBeGreaterThanOrEqual(25);
    // 70 HP -> dưới 4 chuỗi
    expect(Math.ceil(70 / chuoi)).toBeLessThanOrEqual(3);
  });

  it('Trúc Linh def 12 vẫn hạ được trong một trận hợp lý', () => {
    const chuoi = [8, 8, 14].reduce((s, x) => s + resolveDamage({ amount: x, def: 12 }), 0);
    expect(Math.ceil(120 / chuoi)).toBeLessThanOrEqual(6);
  });

  it('ném lỗi khi amount hoặc multiplierBp không hợp lệ', () => {
    expect(() => resolveDamage({ amount: Number.NaN, def: 1 })).toThrow(/hữu hạn/);
    expect(() => resolveDamage({ amount: 5, def: 1, multiplierBp: -1 })).toThrow(/>= 0/);
    expect(() => resolveDamage({ amount: 5, def: 1, multiplierBp: Number.NaN })).toThrow(/>= 0/);
  });

  it('kết quả luôn là số nguyên', () => {
    for (const amount of [3, 7, 8, 13, 14, 26]) {
      for (const def of [0, 4, 6, 12, 14]) {
        expect(Number.isInteger(resolveDamage({ amount, def }))).toBe(true);
      }
    }
  });
});
