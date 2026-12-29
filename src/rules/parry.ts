/**
 * Hỏa Phản — máy trạng thái đỡ phản đòn. Hàm thuần, test headless.
 *
 * Đặc tả: docs/02-gameplay.md §3.1 node H1 —
 *   "Đỡ đúng nhịp (cửa sổ 0.18s) → phản đòn 200% sát thương"
 * và lời Hỏa Lang trong act1-rung-tap-su-rescue.json:
 *   "Đỡ đúng nhịp, TRẢ LẠI GẤP ĐÔI."
 * -> 200% ở đây là 2× sát thương của ĐÒN VỪA ĐỠ, trả ngược lại kẻ tấn công;
 *    không phải 2× sát thương đòn đánh thường của người chơi.
 *
 * `docs/03-man-choi.md` dòng 65 ghi Màn 1 "dạy đỡ ≠ né": đỡ là một hành động
 * riêng, có rủi ro riêng — nên bấm hụt phải bị phạt, nếu không thì bấm loạn là
 * chiến thuật tối ưu và cơ chế "đúng nhịp" mất sạch ý nghĩa.
 *
 * Tài liệu KHÔNG ghi thời gian phạt khi bấm hụt; `WHIFF_LOCK_MS` và
 * `COOLDOWN_MS` dưới đây là lựa chọn thiết kế, đã ghi vào docs/02 §3.1.
 */

/** Cửa sổ đỡ ăn đòn — docs/02 §3.1. */
export const PARRY_WINDOW_MS = 180;

/** Phản lại gấp đôi sát thương đã đỡ (phần vạn). */
export const PARRY_REFLECT_BP = 20_000;

/** Bấm hụt: khoá cứng, không đánh không đỡ được. */
export const WHIFF_LOCK_MS = 260;

/** Hồi chiêu tính từ lúc bấm, kể cả khi đỡ trúng. */
export const COOLDOWN_MS = 600;

export interface ParryState {
  /** Mốc cửa sổ đỡ đóng lại. */
  readonly windowUntil: number;
  /** Mốc hết khoá sau khi bấm hụt. 0 = không bị khoá. */
  readonly lockUntil: number;
  /** Mốc được bấm đỡ lần nữa. */
  readonly readyAt: number;
  /** Đã đỡ trúng trong lần bấm hiện tại chưa — chặn một lần bấm đỡ được hai đòn. */
  readonly consumed: boolean;
}

export const idleParry: ParryState = {
  windowUntil: 0,
  lockUntil: 0,
  readyAt: 0,
  consumed: false,
};

/** Cửa sổ đỡ đang mở và chưa dùng. */
export const isGuarding = (s: ParryState, now: number): boolean =>
  !s.consumed && now < s.windowUntil;

/** Đang bị khoá vì bấm hụt. */
export const isWhiffLocked = (s: ParryState, now: number): boolean => now < s.lockUntil;

/** Không cử động được: đang giơ đỡ hoặc đang chịu phạt bấm hụt. */
export const isBusy = (s: ParryState, now: number): boolean =>
  now < s.windowUntil || isWhiffLocked(s, now);

export const canParry = (s: ParryState, now: number): boolean =>
  now >= s.readyAt && !isBusy(s, now);

export interface ParryPressResult {
  readonly state: ParryState;
  /** true khi lần bấm này thật sự mở được cửa sổ đỡ. */
  readonly started: boolean;
}

/**
 * Bấm nút đỡ. Bấm lúc chưa hồi chiêu hoặc đang khoá thì không ăn gì —
 * và cũng KHÔNG gia hạn hình phạt, để một lần lỡ tay không thành chuỗi khoá dài.
 */
export function pressParry(s: ParryState, now: number): ParryPressResult {
  if (!canParry(s, now)) return { state: s, started: false };
  return {
    state: {
      windowUntil: now + PARRY_WINDOW_MS,
      // Hụt thì khoá tiếp ngay sau khi cửa sổ đóng.
      lockUntil: now + PARRY_WINDOW_MS + WHIFF_LOCK_MS,
      readyAt: now + COOLDOWN_MS,
      consumed: false,
    },
    started: true,
  };
}

export interface IncomingHit {
  readonly now: number;
  /** Sát thương đòn đó SẼ gây ra nếu không đỡ được. */
  readonly damage: number;
}

export interface ParryOutcome {
  readonly state: ParryState;
  /** true = đỡ trúng: người chơi không mất máu. */
  readonly parried: boolean;
  /** Sát thương người chơi thật sự chịu. */
  readonly damageTaken: number;
  /** Sát thương trả ngược lại kẻ tấn công. 0 nếu không đỡ được. */
  readonly reflected: number;
}

/**
 * Một đòn đang bay tới. Gọi hàm này THAY CHO việc trừ máu thẳng, để mọi nguồn
 * sát thương đều đi qua cùng một luật đỡ.
 */
export function resolveIncoming(s: ParryState, hit: IncomingHit): ParryOutcome {
  const { now, damage } = hit;
  if (!Number.isFinite(damage) || damage < 0) {
    throw new Error(`resolveIncoming: damage phải >= 0 và hữu hạn, nhận "${String(damage)}"`);
  }

  if (!isGuarding(s, now)) {
    return { state: s, parried: false, damageTaken: damage, reflected: 0 };
  }

  return {
    // Đỡ xong là đóng cửa sổ: một lần bấm chỉ đỡ được MỘT đòn.
    // Cũng gỡ luôn hình phạt bấm hụt — đã đỡ trúng thì không phải là hụt.
    state: { ...s, consumed: true, lockUntil: 0 },
    parried: true,
    damageTaken: 0,
    reflected: Math.max(1, Math.floor((damage * PARRY_REFLECT_BP) / 10_000)),
  };
}
