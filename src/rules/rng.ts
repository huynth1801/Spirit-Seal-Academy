import { BP } from './types';

/**
 * PRNG có seed. `Math.random()` bị cấm trong `src/rules/` — không có seed thì
 * không tài nào tái hiện được bug kiểu "bắt hụt 5 lần liên tiếp" mà người chơi báo.
 */
export interface Rng {
  /** Số nguyên không dấu 32 bit kế tiếp. */
  nextUint32(): number;
  /** Số nguyên trong [0, maxExclusive). Không lệch phân phối (loại bỏ modulo bias). */
  nextInt(maxExclusive: number): number;
  /** Nhánh RNG độc lập, suy ra từ seed gốc — để hệ thống này không ăn trộm số của hệ thống kia. */
  fork(label: string): Rng;
}

const UINT32 = 0x1_0000_0000;

/** Băm chuỗi thành uint32 (FNV-1a) — dùng để trộn nhãn vào seed khi fork. */
function hashLabel(label: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < label.length; i += 1) {
    h ^= label.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32 — nhỏ, nhanh, chất lượng đủ tốt cho game. */
export function createRng(seed: number): Rng {
  if (!Number.isFinite(seed)) {
    throw new Error(`createRng: seed phải là số hữu hạn, nhận "${String(seed)}"`);
  }
  let state = seed >>> 0;

  const nextUint32 = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };

  const nextInt = (maxExclusive: number): number => {
    // Chặn trên: nguồn chỉ cho ra uint32. maxExclusive > 2^32 làm `limit` thành 0,
    // mọi giá trị đều bị loại -> vòng rejection quay vô tận và treo game.
    if (!Number.isInteger(maxExclusive) || maxExclusive <= 0 || maxExclusive > UINT32) {
      throw new Error(
        `nextInt: maxExclusive phải là số nguyên trong [1, 2^32], nhận "${String(maxExclusive)}"`,
      );
    }
    // Rejection sampling: bỏ phần dư ở đuôi để mọi giá trị có xác suất bằng nhau.
    const limit = UINT32 - (UINT32 % maxExclusive);
    let value = nextUint32();
    while (value >= limit) value = nextUint32();
    return value % maxExclusive;
  };

  return {
    nextUint32,
    nextInt,
    fork: (label: string): Rng => createRng((seed ^ hashLabel(label)) >>> 0),
  };
}

/** Gieo xúc xắc theo tỉ lệ bp. `rate <= 0` luôn trượt, `rate >= BP` luôn trúng. */
export function rollBp(rate: number, rng: Rng): boolean {
  if (rate <= 0) return false;
  if (rate >= BP) return true;
  return rng.nextInt(BP) < rate;
}
