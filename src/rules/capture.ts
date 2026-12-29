import { BP, type EnemyStatus, type GemId, type RarityId } from './types';
import { rollBp, type Rng } from './rng';

/**
 * Tỉ lệ bắt quái — docs/02-gameplay.md §4.2.
 * Mọi phép tính là SỐ NGUYÊN bp: float cho kết quả lệch chữ số cuối giữa các máy,
 * và bug "cùng điều kiện khác kết quả" thì không tài nào tái hiện.
 */

export const BASE_BP: Readonly<Record<RarityId, number>> = {
  thuong: 5_500,
  tinh_anh: 2_500,
  hiem: 1_000,
  du_anh: 800,
};

export const GEM_BP: Readonly<Record<GemId, number>> = {
  ngoc_thuong: 10_000,
  ngoc_tinh_anh: 13_500,
  an_phong_he: 16_000,
};

/** Hệ số 1.2 của docs/02 — nới số này nếu muốn máu quái ảnh hưởng nặng hơn. */
export const HP_COEFF_BP = 12_000;
export const ELEMENT_BP = 1_500;
export const STUN_BP = 2_000;
/** Choáng từ Nén Ấn khi đã học node L6 Phong Ấn Thủ. */
export const STUN_BP_PHONG_AN_THU = 3_500;
export const SLOW_BP = 1_000;
export const FLOOR_BP = 500;
export const CEIL_BP = 9_500;

/**
 * Kẹp tỉ lệ vào [FLOOR_BP, CEIL_BP] — không bao giờ khoá chết 0%, cũng không bao giờ
 * chắc chắn 100%.
 *
 * Lưu ý: với bảng số hiện tại, SÀN không đạt tới qua đường thường (giá trị thấp nhất
 * có thể là `du_anh` đầy máu = 800bp). Giữ lại như lưới an toàn cho lần cân bằng sau,
 * và tách ra thành hàm riêng để test được trực tiếp thay vì thành nhánh chết.
 */
export const clampRateBp = (rate: number): number =>
  Math.min(CEIL_BP, Math.max(FLOOR_BP, rate));

/** Ngưỡng máu mở lượt bắt: 25% thường, nới lên 35% khi quái đang Choáng/Trói. */
export const CAPTURE_HP_THRESHOLD_BP = 2_500;
export const CAPTURE_HP_THRESHOLD_STUNNED_BP = 3_500;

export interface CaptureInput {
  readonly rarity: RarityId;
  readonly hp: number;
  readonly maxHp: number;
  readonly status: EnemyStatus;
  readonly gem: GemId;
  /** Ngọc có đúng hệ của quái không — Ấn Phong Hệ tụt về ×1.0 nếu sai hệ. */
  readonly gemElementMatches: boolean;
  /** Đòn hạ cuối có khắc hệ quái không. */
  readonly finisherMatchedElement: boolean;
  /** Người chơi đã học node Lôi L6 chưa. */
  readonly hasPhongAnThu: boolean;
  /** Boss cốt truyện không bắt được; Dư Ảnh chỉ bắt được ở chế độ tái đấu. */
  readonly isStoryBoss: boolean;
}

export type CaptureBlockedReason = 'story_boss' | 'hp_too_high';

export type CaptureEligibility =
  | { readonly eligible: true }
  | { readonly eligible: false; readonly reason: CaptureBlockedReason };

function assertHp(hp: number, maxHp: number): void {
  if (!Number.isFinite(maxHp) || maxHp <= 0) {
    throw new Error(`captureRate: maxHp phải > 0, nhận "${String(maxHp)}"`);
  }
  if (!Number.isFinite(hp) || hp < 0 || hp > maxHp) {
    throw new Error(`captureRate: hp phải nằm trong [0, ${maxHp}], nhận "${String(hp)}"`);
  }
}

const isHeldStill = (s: EnemyStatus): boolean => s.stunned || s.rooted;

/** Máu hiện tại tính theo bp của máu tối đa. */
export function hpRatioBp(hp: number, maxHp: number): number {
  assertHp(hp, maxHp);
  return Math.floor((hp * BP) / maxHp);
}

/** Có được phép ném ngọc chưa — docs/02 §4.1. */
export function checkEligibility(i: CaptureInput): CaptureEligibility {
  if (i.isStoryBoss) return { eligible: false, reason: 'story_boss' };
  const threshold = isHeldStill(i.status)
    ? CAPTURE_HP_THRESHOLD_STUNNED_BP
    : CAPTURE_HP_THRESHOLD_BP;
  if (hpRatioBp(i.hp, i.maxHp) > threshold) {
    return { eligible: false, reason: 'hp_too_high' };
  }
  return { eligible: true };
}

/** Tỉ lệ bắt, đã kẹp trong [FLOOR_BP, CEIL_BP]. */
export function captureRateBp(i: CaptureInput): number {
  assertHp(i.hp, i.maxHp);

  // 1. Hệ số máu: BP (đầy máu) .. BP + HP_COEFF_BP (sắp chết)
  const hpFactorBp = BP + Math.floor(((i.maxHp - i.hp) * HP_COEFF_BP) / i.maxHp);

  // 2. Cộng dồn thưởng khắc hệ + trạng thái. Choáng/Trói đè lên Làm chậm, không cộng cả hai.
  let bonusBp = BP;
  if (i.finisherMatchedElement) bonusBp += ELEMENT_BP;
  if (isHeldStill(i.status)) {
    bonusBp += i.hasPhongAnThu ? STUN_BP_PHONG_AN_THU : STUN_BP;
  } else if (i.status.slowed) {
    bonusBp += SLOW_BP;
  }

  // 3. Ấn Phong Hệ ném sai hệ thì mất hết ưu thế.
  const gemBp = i.gem === 'an_phong_he' && !i.gemElementMatches ? BP : GEM_BP[i.gem];

  // 4. Nhân dồn, chia lại sau mỗi bước để không tràn số nguyên.
  let rate = BASE_BP[i.rarity];
  rate = Math.floor((rate * hpFactorBp) / BP);
  rate = Math.floor((rate * bonusBp) / BP);
  rate = Math.floor((rate * gemBp) / BP);

  return clampRateBp(rate);
}

export type CaptureAttempt =
  | { readonly outcome: 'blocked'; readonly reason: CaptureBlockedReason }
  | { readonly outcome: 'caught'; readonly rateBp: number }
  | { readonly outcome: 'escaped'; readonly rateBp: number; readonly enrageMs: number };

/** Bắt hụt thì quái cuồng nộ 3 giây chứ không biến mất — docs/02 §4.4. */
export const ENRAGE_MS = 3_000;

export function attemptCapture(i: CaptureInput, rng: Rng): CaptureAttempt {
  const gate = checkEligibility(i);
  if (!gate.eligible) return { outcome: 'blocked', reason: gate.reason };

  const rateBp = captureRateBp(i);
  return rollBp(rateBp, rng)
    ? { outcome: 'caught', rateBp }
    : { outcome: 'escaped', rateBp, enrageMs: ENRAGE_MS };
}
