/**
 * Máy trạng thái combo của Lang Ám — hàm THUẦN, không đụng Phaser.
 *
 * Tách khỏi class sprite vì đây là hợp đồng thiết kế của cả Màn 1: Hỏa Lang nói với
 * người chơi "ta hay hụt nhịp sau nhát thứ ba" (data/dialogue/act1-rung-tap-su-boss.json).
 * Lời tiền bối là THÔNG TIN CHIẾN THUẬT. Nếu code lệch khỏi lời thoại thì bài học của
 * màn hỏng — nên luật này phải test được mà không cần dựng cả game lên.
 */

export type BossPhase = 'approach' | 'windup' | 'swipe' | 'between' | 'opening' | 'recover';

export interface BossPatternConfig {
  readonly engageRange: number;
  readonly windupMs: number;
  readonly swipeMs: number;
  readonly betweenSwipesMs: number;
  readonly swipeCount: number;
  readonly openingMs: number;
  readonly recoverMs: number;
}

export interface BossPatternState {
  readonly phase: BossPhase;
  /** Mốc thời gian kết thúc pha hiện tại. `approach` không có hạn nên dùng 0. */
  readonly until: number;
  readonly swipesDone: number;
  /** Nhát hiện tại đã chạm người chơi chưa — mỗi nhát chỉ gây sát thương một lần. */
  readonly swipeConsumed: boolean;
}

export const initialBossState: BossPatternState = {
  phase: 'approach',
  until: 0,
  swipesDone: 0,
  swipeConsumed: true,
};

export interface BossPatternInput {
  readonly now: number;
  /** Khoảng cách ngang tới người chơi. */
  readonly distance: number;
}

function at(phase: BossPhase, now: number, ms: number, swipesDone: number, consumed: boolean): BossPatternState {
  return { phase, until: now + ms, swipesDone, swipeConsumed: consumed };
}

export function stepBossPattern(
  s: BossPatternState,
  input: BossPatternInput,
  cfg: BossPatternConfig,
): BossPatternState {
  const { now, distance } = input;

  switch (s.phase) {
    case 'approach':
      // Chỉ mở combo khi người chơi vào tầm. Ra khỏi tầm giữa chừng vẫn đánh hết combo.
      return distance <= cfg.engageRange ? at('windup', now, cfg.windupMs, 0, true) : s;

    case 'windup':
      return now >= s.until ? at('swipe', now, cfg.swipeMs, s.swipesDone, false) : s;

    case 'swipe': {
      if (now < s.until) return s;
      const done = s.swipesDone + 1;
      return done >= cfg.swipeCount
        ? at('opening', now, cfg.openingMs, done, true)
        : at('between', now, cfg.betweenSwipesMs, done, true);
    }

    case 'between':
      return now >= s.until ? at('swipe', now, cfg.swipeMs, s.swipesDone, false) : s;

    case 'opening':
      return now >= s.until ? at('recover', now, cfg.recoverMs, s.swipesDone, true) : s;

    case 'recover':
      return now >= s.until ? { ...initialBossState } : s;

    default: {
      const exhaustive: never = s.phase;
      throw new Error(`Pha boss lạ: ${String(exhaustive)}`);
    }
  }
}

/** Đang ở cửa sổ phản công — lúc này sát thương lên boss được nhân lên. */
export const isOpening = (s: BossPatternState): boolean => s.phase === 'opening';

/** Nhát vuốt đang có hiệu lực và chưa chạm ai. */
export const hasLiveSwipe = (s: BossPatternState): boolean =>
  s.phase === 'swipe' && !s.swipeConsumed;

export const consumeSwipe = (s: BossPatternState): BossPatternState =>
  s.swipeConsumed ? s : { ...s, swipeConsumed: true };
