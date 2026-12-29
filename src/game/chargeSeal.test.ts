import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHARGE_SEAL } from './constants';

/**
 * Oracle: docs/02-gameplay.md §3.1 — ĐỌC TỪ TÀI LIỆU, không chép từ code.
 *
 *   L1 ★ Nén Ấn: giữ 0.8s → nổ vùng 3 ô, Choáng 1s. Quá 1.6s → tự choáng 0.8s
 *
 * Code từng để `minChargeMs: 400`. 0.4s là cấp 1 của Tam Ấn (L4), một kỹ năng
 * KHÁC — chép nhầm sang đây thì Nén Ấn mạnh hơn thiết kế gấp đôi về nhịp, mà
 * chẳng test nào biết.
 */
const DOC = readFileSync('docs/02-gameplay.md', 'utf8');

/**
 * Dòng tài liệu có BỐN mốc giây, theo đúng thứ tự:
 *   [0] 0.8s — giữ tối thiểu   [1] 1s — thời lượng Choáng gây ra
 *   [2] 1.6s — quá tay          [3] 0.8s — tự choáng
 */
function dòngNénẤn(): string {
  const dòng = DOC.split('\n').find((l) => l.includes('**Nén Ấn**'));
  if (dòng === undefined) throw new Error('docs/02 không còn dòng tả Nén Ấn — tài liệu đã đổi?');
  return dòng;
}

const giây = (dòng: string, thứ_tự: number): number => {
  const số = [...dòng.matchAll(/`([\d.]+)s`/g)].map((m) => Number(m[1]));
  const v = số[thứ_tự];
  if (v === undefined) throw new Error(`dòng Nén Ấn không có đủ ${String(thứ_tự + 1)} mốc thời gian`);
  return Math.round(v * 1000);
};

describe('CHARGE_SEAL khớp docs/02 §3.1', () => {
  it('thời gian giữ tối thiểu đúng bằng con số trong tài liệu', () => {
    expect(CHARGE_SEAL.minChargeMs).toBe(giây(dòngNénẤn(), 0));
  });

  it('quá mốc này thì tự choáng — cũng đúng bằng tài liệu', () => {
    expect(CHARGE_SEAL.maxChargeMs).toBe(giây(dòngNénẤn(), 2));
  });

  it('thời gian tự choáng đúng bằng tài liệu', () => {
    expect(CHARGE_SEAL.selfStunMs).toBe(giây(dòngNénẤn(), 3));
  });

  /**
   * CHƯA KHOÁ: tài liệu ghi "Choáng 1s" còn code để `stunMsAtMax: 1200`.
   *
   * Không tự ý sửa vì hai bên đang mô tả hai thứ khác nhau: tài liệu nói
   * choáng ở mức giữ chuẩn, còn code dốc tuyến tính từ 0 (ở mốc tối thiểu)
   * lên `stunMsAtMax` (ở mốc quá tay) — ở mức giữ chuẩn code cho choáng 0.
   * Đây là lệch MÔ HÌNH, không phải lệch con số, nên cần người quyết.
   */
  it('thời lượng choáng nằm trong khoảng hợp lý quanh con số tài liệu', () => {
    const tài_liệu = giây(dòngNénẤn(), 1);
    expect(CHARGE_SEAL.stunMsAtMax).toBeGreaterThanOrEqual(tài_liệu);
    expect(CHARGE_SEAL.stunMsAtMax).toBeLessThanOrEqual(tài_liệu * 2);
  });
});

describe('các mốc nén Ấn hợp lý với nhau', () => {
  it('mốc tối thiểu nhỏ hơn mốc quá tay', () => {
    expect(CHARGE_SEAL.minChargeMs).toBeLessThan(CHARGE_SEAL.maxChargeMs);
  });

  it('giữ càng lâu càng mạnh', () => {
    expect(CHARGE_SEAL.damageAtMax).toBeGreaterThan(CHARGE_SEAL.damageAtMin);
  });

  it('hồi chiêu không ngắn hơn thời gian nén tối thiểu — nếu không thì spam được', () => {
    expect(CHARGE_SEAL.cooldownMs).toBeGreaterThanOrEqual(CHARGE_SEAL.minChargeMs);
  });
});
