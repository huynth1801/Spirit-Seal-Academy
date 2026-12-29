import { describe, expect, it } from 'vitest';
import {
  consumeSwipe,
  hasLiveSwipe,
  initialBossState,
  isOpening,
  stepBossPattern,
  type BossPatternConfig,
  type BossPatternState,
  type BossPhase,
} from './bossPattern';

/** Oracle: docs/03 §Map 1 + docs/05 — "combo 3 nhát, SAU NHÁT THỨ BA hụt nhịp 0.6s". */
const CFG: BossPatternConfig = {
  engageRange: 54,
  windupMs: 320,
  swipeMs: 180,
  betweenSwipesMs: 140,
  swipeCount: 3,
  openingMs: 600,
  recoverMs: 500,
};

const IN_RANGE = 10;
const OUT_OF_RANGE = 500;

/** Chạy mô phỏng theo bước 10ms, ghi lại mốc thời gian mỗi lần đổi pha. */
function simulate(
  totalMs: number,
  distanceAt: (now: number) => number = () => IN_RANGE,
): Array<{ at: number; phase: BossPhase }> {
  let s = initialBossState;
  const log: Array<{ at: number; phase: BossPhase }> = [{ at: 0, phase: s.phase }];
  for (let now = 0; now <= totalMs; now += 10) {
    const next = stepBossPattern(s, { now, distance: distanceAt(now) }, CFG);
    if (next.phase !== s.phase) log.push({ at: now, phase: next.phase });
    s = next;
  }
  return log;
}

describe('stepBossPattern — mạch combo', () => {
  it('đứng yên ở approach khi người chơi ngoài tầm', () => {
    const s = stepBossPattern(initialBossState, { now: 100, distance: OUT_OF_RANGE }, CFG);
    expect(s).toBe(initialBossState);
  });

  it('vào đúng tầm engageRange thì mở combo', () => {
    expect(stepBossPattern(initialBossState, { now: 0, distance: 54 }, CFG).phase).toBe('windup');
    expect(stepBossPattern(initialBossState, { now: 0, distance: 55 }, CFG).phase).toBe('approach');
  });

  it('ĐÚNG 3 nhát vuốt rồi mới tới cửa sổ hở — không phải 2, không phải 4', () => {
    const log = simulate(4_000);
    const firstOpening = log.findIndex((e) => e.phase === 'opening');
    expect(firstOpening).toBeGreaterThan(0);
    expect(log.slice(0, firstOpening).filter((e) => e.phase === 'swipe')).toHaveLength(CFG.swipeCount);
  });

  it('mỗi pha kéo dài ĐÚNG số ms đã khai báo trong config', () => {
    const log = simulate(4_000);
    // Thời lượng pha = khoảng cách tới lần đổi pha kế tiếp.
    const durations = log.slice(0, -1).map((e, i) => ({ phase: e.phase, ms: log[i + 1]!.at - e.at }));
    const expected: Partial<Record<string, number>> = {
      windup: CFG.windupMs,
      swipe: CFG.swipeMs,
      between: CFG.betweenSwipesMs,
      opening: CFG.openingMs,
      recover: CFG.recoverMs,
    };
    const checked = durations.filter((d) => expected[d.phase] !== undefined);
    expect(checked.length).toBeGreaterThanOrEqual(8);
    for (const d of checked) {
      expect(d.ms, `pha ${d.phase}`).toBe(expected[d.phase]);
    }
  });

  it('cửa sổ hở đến NGAY SAU nhát thứ ba, không phải sau nhát nào khác', () => {
    const log = simulate(4_000);
    const idx = log.findIndex((e) => e.phase === 'opening');
    expect(idx).toBeGreaterThan(0);
    expect(log[idx - 1]?.phase).toBe('swipe');
    expect(log.slice(0, idx).filter((e) => e.phase === 'swipe')).toHaveLength(3);
  });

  it('cửa sổ hở kéo dài đúng 600ms như lời Hỏa Lang nói trong thoại', () => {
    const log = simulate(4_000);
    const open = log.find((e) => e.phase === 'opening');
    const after = log.find((e) => e.phase === 'recover');
    expect(open).toBeDefined();
    expect(after).toBeDefined();
    expect(after!.at - open!.at).toBe(CFG.openingMs);
  });

  it('một vòng combo đi đúng thứ tự pha rồi quay lại approach', () => {
    const log = simulate(4_000);
    // Cắt đúng một vòng: từ đầu tới lần quay lại `approach` đầu tiên.
    const backToApproach = log.findIndex((e, i) => i > 0 && e.phase === 'approach');
    expect(backToApproach).toBeGreaterThan(0);
    expect(log.slice(0, backToApproach + 1).map((e) => e.phase)).toEqual([
      'approach', 'windup',
      'swipe', 'between', 'swipe', 'between', 'swipe',
      'opening', 'recover', 'approach',
    ]);
  });

  it('người chơi chạy ra xa giữa combo thì boss VẪN đánh hết 3 nhát', () => {
    // Vào tầm đúng 1 lần ở t=0, sau đó chạy xa mãi.
    const log = simulate(3_000, (now) => (now === 0 ? IN_RANGE : OUT_OF_RANGE));
    expect(log.filter((e) => e.phase === 'swipe')).toHaveLength(3);
    expect(log.some((e) => e.phase === 'opening')).toBe(true);
  });

  it('mỗi pha giữ nguyên trạng thái cho tới khi hết giờ (không nhảy sớm)', () => {
    let s = stepBossPattern(initialBossState, { now: 0, distance: IN_RANGE }, CFG);
    expect(s.phase).toBe('windup');
    s = stepBossPattern(s, { now: CFG.windupMs - 1, distance: IN_RANGE }, CFG);
    expect(s.phase).toBe('windup');
    s = stepBossPattern(s, { now: CFG.windupMs, distance: IN_RANGE }, CFG);
    expect(s.phase).toBe('swipe');
  });

  it('pha lạ trong state thì ném lỗi rõ ràng chứ không âm thầm bỏ qua', () => {
    const broken = { ...initialBossState, phase: 'nhay_mua' as BossPhase };
    expect(() => stepBossPattern(broken, { now: 0, distance: 0 }, CFG)).toThrow(/Pha boss lạ/);
  });

  it('không mutate state truyền vào', () => {
    const before = { ...initialBossState };
    stepBossPattern(initialBossState, { now: 0, distance: IN_RANGE }, CFG);
    expect(initialBossState).toEqual(before);
  });
});

describe('isOpening', () => {
  it('chỉ đúng ở pha opening', () => {
    const phases: BossPhase[] = ['approach', 'windup', 'swipe', 'between', 'opening', 'recover'];
    for (const phase of phases) {
      expect(isOpening({ ...initialBossState, phase }), phase).toBe(phase === 'opening');
    }
  });
});

describe('hasLiveSwipe / consumeSwipe', () => {
  const swiping: BossPatternState = {
    phase: 'swipe',
    until: 1_000,
    swipesDone: 1,
    swipeConsumed: false,
  };

  it('nhát đang bay và chưa chạm ai -> true', () => {
    expect(hasLiveSwipe(swiping)).toBe(true);
  });

  it('nhát đã chạm rồi -> false, không gây sát thương hai lần', () => {
    expect(hasLiveSwipe(consumeSwipe(swiping))).toBe(false);
  });

  it('ngoài pha swipe thì luôn false dù cờ chưa dùng', () => {
    expect(hasLiveSwipe({ ...swiping, phase: 'opening' })).toBe(false);
    expect(hasLiveSwipe({ ...swiping, phase: 'windup' })).toBe(false);
  });

  it('consumeSwipe gọi lại trả về đúng object cũ, không tạo rác', () => {
    const used = consumeSwipe(swiping);
    expect(consumeSwipe(used)).toBe(used);
  });

  it('nhát MỚI trong combo được mở khoá lại — nhát 2 vẫn gây sát thương', () => {
    let s = stepBossPattern(initialBossState, { now: 0, distance: IN_RANGE }, CFG);
    s = stepBossPattern(s, { now: CFG.windupMs, distance: IN_RANGE }, CFG);
    expect(hasLiveSwipe(s)).toBe(true);
    s = consumeSwipe(s);
    expect(hasLiveSwipe(s)).toBe(false);
    // hết nhát 1 -> between -> nhát 2
    s = stepBossPattern(s, { now: CFG.windupMs + CFG.swipeMs, distance: IN_RANGE }, CFG);
    expect(s.phase).toBe('between');
    s = stepBossPattern(s, { now: CFG.windupMs + CFG.swipeMs + CFG.betweenSwipesMs, distance: IN_RANGE }, CFG);
    expect(s.phase).toBe('swipe');
    expect(hasLiveSwipe(s)).toBe(true);
  });
});
