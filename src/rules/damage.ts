/**
 * Công thức sát thương — hàm thuần, vì đây là thứ quyết định một trận đánh
 * dài bao lâu, và con số đó phải kiểm được bằng test chứ không bằng cảm giác.
 *
 * VÌ SAO KHÔNG TRỪ THẲNG `dmg - def`:
 * bộ chiêu Giai đoạn 1 có nhát mạnh nhất là 14, trong khi Lang Ám có def 14.
 * Trừ thẳng thì mọi đòn đều rơi về sàn 1 máu — một chuỗi combo ăn 3 máu trên
 * 650 HP, tức ~217 chuỗi mới hạ được boss, và thưởng "hở sườn" thành vô nghĩa.
 * Giáp theo TỈ LỆ giữ được ý nghĩa ở mọi thang số: def càng cao càng lì, nhưng
 * đòn mạnh vẫn hơn đòn yếu đúng theo tỉ lệ của nó.
 */

/** Quy ra phần vạn (1/10000) để tính bằng số nguyên — xem docs/02 §4.2. */
export const BP_ONE = 10_000;

/**
 * Hệ số sát thương còn lại sau giáp, tính theo phần vạn.
 * `def = 0` -> 10000 (ăn đủ). `def = 100` -> 5000 (còn một nửa).
 */
export function armorFactorBp(def: number): number {
  if (!Number.isFinite(def)) throw new Error(`def phải là số hữu hạn, nhận ${String(def)}`);
  const d = Math.max(0, def);
  return Math.round((100 * BP_ONE) / (100 + d));
}

export interface DamageInput {
  /** Sát thương gốc của đòn, trước mọi hệ số. */
  readonly amount: number;
  /** Giáp của mục tiêu. */
  readonly def: number;
  /**
   * Hệ số thưởng theo phần vạn, nhân TRƯỚC khi trừ giáp
   * (ví dụ 16000 = +60% lúc địch hở sườn). Mặc định 10000 = không đổi.
   */
  readonly multiplierBp?: number;
}

/**
 * Sát thương thực sự ăn vào. Luôn tối thiểu 1 khi đòn có sát thương gốc dương —
 * không có đòn nào vô nghĩa hoàn toàn.
 */
export function resolveDamage(input: DamageInput): number {
  const { amount, def, multiplierBp = BP_ONE } = input;
  if (!Number.isFinite(amount)) throw new Error(`amount phải là số hữu hạn, nhận ${String(amount)}`);
  if (!Number.isFinite(multiplierBp) || multiplierBp < 0) {
    throw new Error(`multiplierBp phải >= 0 và hữu hạn, nhận ${String(multiplierBp)}`);
  }
  if (amount <= 0) return 0;

  const boosted = (amount * multiplierBp) / BP_ONE;
  const afterArmor = (boosted * armorFactorBp(def)) / BP_ONE;
  return Math.max(1, Math.floor(afterArmor));
}
