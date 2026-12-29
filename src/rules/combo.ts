/**
 * Mạch combo 3 nhát — hàm thuần. Tách khỏi Phaser vì đây là thứ quyết định
 * "đánh có đã không", và cảm giác đó đến từ các mốc ms chứ không từ hình ảnh.
 */

export interface ComboConfig {
  /** Số nhát trong một chuỗi. */
  readonly length: number;
  /** Thời gian mỗi nhát có hiệu lực (khoá nhân vật). */
  readonly activeMs: readonly number[];
  /** Sau khi nhát kết thúc, còn bấy nhiêu ms để nối nhát tiếp theo. */
  readonly windowMs: number;
  readonly damage: readonly number[];
  /**
   * Khoá sau khi đánh hết chuỗi — docs/02 §2.1: "chỗ người chơi bị phạt nếu tham".
   * Đây là chủ đề cốt truyện được mã hoá thành cơ chế, không phải con số tuỳ ý.
   */
  readonly recoveryMs: number;
}

export interface ComboState {
  /** 0 = không đánh. 1..length = đang ở nhát thứ mấy. */
  readonly index: number;
  /** Mốc nhát hiện tại hết hiệu lực. */
  readonly activeUntil: number;
  /** Mốc hết hạn nối nhát. Quá mốc này thì chuỗi reset. */
  readonly chainUntil: number;
  /** Mốc hết khoá hồi chiêu sau nhát cuối. Trong lúc này bấm không ăn. */
  readonly recoverUntil: number;
}

export const idleCombo: ComboState = { index: 0, activeUntil: 0, chainUntil: 0, recoverUntil: 0 };

export interface ComboResult {
  readonly state: ComboState;
  /** Nhát vừa BẮT ĐẦU ở bước này (1-based), hoặc null nếu không có nhát mới. */
  readonly started: number | null;
}

function assertConfig(cfg: ComboConfig): void {
  if (cfg.length < 1) throw new Error(`ComboConfig: length phải >= 1, nhận ${String(cfg.length)}`);
  if (cfg.activeMs.length < cfg.length || cfg.damage.length < cfg.length) {
    throw new Error(`ComboConfig: activeMs và damage phải có đủ ${String(cfg.length)} phần tử`);
  }
  if (cfg.recoveryMs < 0) {
    throw new Error(`ComboConfig: recoveryMs phải >= 0, nhận ${String(cfg.recoveryMs)}`);
  }
}

/** Nhát đang có hiệu lực (hitbox bật). */
export const isActive = (s: ComboState, now: number): boolean => s.index > 0 && now < s.activeUntil;

/** Đang trong khoá hồi chiêu sau nhát cuối — bấm không ăn, nhưng hitbox đã tắt. */
export const isRecovering = (s: ComboState, now: number): boolean => now < s.recoverUntil;

/** Khoá di chuyển: lúc nhát đang bay HOẶC lúc còn hồi chiêu. */
export const isLocked = (s: ComboState, now: number): boolean =>
  isActive(s, now) || isRecovering(s, now);

export function damageOf(s: ComboState, cfg: ComboConfig): number {
  if (s.index < 1) return 0;
  const d = cfg.damage[s.index - 1];
  if (d === undefined) throw new Error(`ComboConfig: thiếu sát thương cho nhát ${String(s.index)}`);
  return d;
}

/**
 * Tiến một bước. `pressed` = người chơi vừa bấm nút đánh ở frame này.
 *
 * Bấm trong lúc nhát đang bay thì BỊ BỎ QUA — nếu cho nối ngay thì bấm loạn
 * sẽ nhanh hơn bấm đúng nhịp, và combo mất hết ý nghĩa.
 */
export function stepCombo(
  s: ComboState,
  input: { readonly now: number; readonly pressed: boolean },
  cfg: ComboConfig,
): ComboResult {
  assertConfig(cfg);
  const { now, pressed } = input;

  if (isActive(s, now)) return { state: s, started: null };

  // Hồi chiêu sau nhát cuối: bấm cũng không ăn. Đây là hình phạt cho việc tham đòn.
  if (isRecovering(s, now)) return { state: s, started: null };

  // Hết hạn nối -> chuỗi đứt, lần bấm sau tính là nhát 1.
  const chainAlive = s.index > 0 && now < s.chainUntil;
  if (!pressed) {
    return chainAlive ? { state: s, started: null } : { state: idleCombo, started: null };
  }

  const next = chainAlive && s.index < cfg.length ? s.index + 1 : 1;
  const active = cfg.activeMs[next - 1];
  if (active === undefined) throw new Error(`ComboConfig: thiếu activeMs cho nhát ${String(next)}`);

  const endOfSwing = now + active;
  const isLast = next === cfg.length;
  return {
    state: {
      index: next,
      activeUntil: endOfSwing,
      // Nhát cuối không nối tiếp được: chuỗi đứt ngay, rồi khoá hồi chiêu.
      chainUntil: isLast ? endOfSwing : endOfSwing + cfg.windowMs,
      recoverUntil: isLast ? endOfSwing + cfg.recoveryMs : 0,
    },
    started: next,
  };
}

/** Nhát cuối của chuỗi — dùng để chọn mức juice nặng và cho đòn kết liễu. */
export const isFinisher = (s: ComboState, cfg: ComboConfig): boolean => s.index === cfg.length;
