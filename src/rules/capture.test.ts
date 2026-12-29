import { describe, expect, it } from 'vitest';
import {
  attemptCapture,
  captureRateBp,
  CEIL_BP,
  checkEligibility,
  clampRateBp,
  ENRAGE_MS,
  FLOOR_BP,
  hpRatioBp,
  type CaptureInput,
} from './capture';
import { createRng, type Rng } from './rng';
import { NO_STATUS, type RarityId } from './types';

/**
 * Oracle: bảng docs/02-gameplay.md §4.3, sinh bằng một implementation Python ĐỘC LẬP
 * viết thẳng từ spec §4.2 (không đọc code TS). Hai implementation khớp nhau = dual-oracle.
 * Mốc `hpFULL` còn kiểm được bằng tay: đầy máu thì mọi hệ số = 1 nên tỉ lệ = đúng BASE_BP.
 */
const MAX_HP = 1000;

const input = (over: Partial<CaptureInput> = {}): CaptureInput => ({
  rarity: 'thuong',
  hp: 250,
  maxHp: MAX_HP,
  status: NO_STATUS,
  gem: 'ngoc_thuong',
  gemElementMatches: true,
  finisherMatchedElement: false,
  hasPhongAnThu: false,
  isStoryBoss: false,
  ...over,
});

const atRng = (value: number): Rng => ({ ...createRng(1), nextInt: () => value });

describe('hpRatioBp', () => {
  it.each([
    [1000, 10_000],
    [250, 2_500],
    [100, 1_000],
    [0, 0],
  ])('hp %i/1000 -> %i bp', (hp, expected) => {
    expect(hpRatioBp(hp, MAX_HP)).toBe(expected);
  });

  it.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY])('từ chối maxHp không hợp lệ: %s', (maxHp) => {
    expect(() => hpRatioBp(10, maxHp)).toThrow(/maxHp phải > 0/);
  });

  it.each([-1, 1001, Number.NaN])('từ chối hp ngoài [0, maxHp]: %s', (hp) => {
    expect(() => hpRatioBp(hp, MAX_HP)).toThrow(/hp phải nằm trong/);
  });
});

describe('checkEligibility', () => {
  it('chặn Boss cốt truyện bất kể máu còn bao nhiêu', () => {
    expect(checkEligibility(input({ isStoryBoss: true, hp: 1 }))).toEqual({
      eligible: false,
      reason: 'story_boss',
    });
  });

  it('ngưỡng thường là 25%: đúng 25% thì được, 26% thì chặn', () => {
    expect(checkEligibility(input({ hp: 250 })).eligible).toBe(true);
    expect(checkEligibility(input({ hp: 251 }))).toEqual({ eligible: false, reason: 'hp_too_high' });
  });

  it('Choáng nới ngưỡng lên 35%: 350 được, 351 bị chặn', () => {
    const stunned = { ...NO_STATUS, stunned: true };
    expect(checkEligibility(input({ hp: 350, status: stunned })).eligible).toBe(true);
    expect(checkEligibility(input({ hp: 351, status: stunned }))).toEqual({
      eligible: false,
      reason: 'hp_too_high',
    });
  });

  it('Trói nới ngưỡng y như Choáng', () => {
    expect(checkEligibility(input({ hp: 350, status: { ...NO_STATUS, rooted: true } })).eligible).toBe(true);
  });

  it('Làm chậm KHÔNG nới ngưỡng — chỉ Choáng/Trói mới nới', () => {
    expect(checkEligibility(input({ hp: 300, status: { ...NO_STATUS, slowed: true } }))).toEqual({
      eligible: false,
      reason: 'hp_too_high',
    });
  });
});

describe('captureRateBp — khớp bảng docs/02 §4.3', () => {
  it.each<[RarityId, number]>([
    ['thuong', 9_500],
    ['tinh_anh', 4_750],
    ['hiem', 1_900],
    ['du_anh', 1_520],
  ])('hp 25%%, ngọc thường: %s -> %i bp', (rarity, expected) => {
    expect(captureRateBp(input({ rarity, hp: 250 }))).toBe(expected);
  });

  it.each<[RarityId, number]>([
    ['thuong', 9_500],
    ['tinh_anh', 5_200],
    ['hiem', 2_080],
    ['du_anh', 1_664],
  ])('hp 10%%, ngọc thường: %s -> %i bp', (rarity, expected) => {
    expect(captureRateBp(input({ rarity, hp: 100 }))).toBe(expected);
  });

  it.each<[RarityId, number]>([
    ['tinh_anh', 6_412],
    ['hiem', 2_565],
    ['du_anh', 2_052],
  ])('hp 25%% + Choáng + khắc hệ: %s -> %i bp', (rarity, expected) => {
    expect(
      captureRateBp(
        input({ rarity, hp: 250, status: { ...NO_STATUS, stunned: true }, finisherMatchedElement: true }),
      ),
    ).toBe(expected);
  });

  it.each<[RarityId, number]>([
    ['tinh_anh', 7_800],
    ['hiem', 3_120],
    ['du_anh', 2_496],
  ])('hp 10%% + Choáng + khắc hệ + L6 Phong Ấn Thủ: %s -> %i bp', (rarity, expected) => {
    expect(
      captureRateBp(
        input({
          rarity,
          hp: 100,
          status: { ...NO_STATUS, stunned: true },
          finisherMatchedElement: true,
          hasPhongAnThu: true,
        }),
      ),
    ).toBe(expected);
  });

  it.each<[RarityId, number]>([
    ['hiem', 4_992],
    ['du_anh', 3_993],
  ])('…thêm Ấn Phong Hệ đúng hệ: %s -> %i bp', (rarity, expected) => {
    expect(
      captureRateBp(
        input({
          rarity,
          hp: 100,
          status: { ...NO_STATUS, stunned: true },
          finisherMatchedElement: true,
          hasPhongAnThu: true,
          gem: 'an_phong_he',
        }),
      ),
    ).toBe(expected);
  });

  it('Ấn Phong Hệ ném SAI hệ thì tụt về đúng mức ngọc thường', () => {
    const wrong = captureRateBp(input({ rarity: 'hiem', hp: 100, gem: 'an_phong_he', gemElementMatches: false }));
    const plain = captureRateBp(input({ rarity: 'hiem', hp: 100, gem: 'ngoc_thuong' }));
    expect(wrong).toBe(2_080);
    expect(wrong).toBe(plain);
  });

  it('Ngọc Tinh Anh nhân 1.35 lên tỉ lệ nền', () => {
    expect(captureRateBp(input({ rarity: 'hiem', hp: 100, gem: 'ngoc_tinh_anh' }))).toBe(2_808);
  });

  it('đầy máu thì mọi hệ số = 1 -> tỉ lệ đúng bằng BASE_BP (kiểm được bằng tay)', () => {
    expect(captureRateBp(input({ rarity: 'thuong', hp: MAX_HP }))).toBe(5_500);
    expect(captureRateBp(input({ rarity: 'tinh_anh', hp: MAX_HP }))).toBe(2_500);
    expect(captureRateBp(input({ rarity: 'hiem', hp: MAX_HP }))).toBe(1_000);
    expect(captureRateBp(input({ rarity: 'du_anh', hp: MAX_HP }))).toBe(800);
  });

  it('hp = 0 đẩy hệ số máu lên kịch trần 2.2', () => {
    expect(captureRateBp(input({ rarity: 'hiem', hp: 0 }))).toBe(2_200);
    expect(captureRateBp(input({ rarity: 'du_anh', hp: 0 }))).toBe(1_760);
  });

  it('Choáng đè lên Làm chậm, không cộng dồn cả hai', () => {
    const both = captureRateBp(input({ rarity: 'hiem', hp: 100, status: { stunned: true, rooted: false, slowed: true } }));
    const stunOnly = captureRateBp(input({ rarity: 'hiem', hp: 100, status: { ...NO_STATUS, stunned: true } }));
    expect(both).toBe(stunOnly);
  });

  it('Làm chậm một mình vẫn cộng thưởng, ít hơn Choáng', () => {
    const slow = captureRateBp(input({ rarity: 'hiem', hp: 100, status: { ...NO_STATUS, slowed: true } }));
    const stun = captureRateBp(input({ rarity: 'hiem', hp: 100, status: { ...NO_STATUS, stunned: true } }));
    const none = captureRateBp(input({ rarity: 'hiem', hp: 100 }));
    expect(slow).toBeGreaterThan(none);
    expect(slow).toBeLessThan(stun);
  });

  it('máu càng thấp tỉ lệ càng cao, đơn điệu không giật', () => {
    const rates = [1000, 750, 500, 250, 100, 0].map((hp) => captureRateBp(input({ rarity: 'hiem', hp })));
    for (let i = 1; i < rates.length; i += 1) {
      expect(rates[i]!).toBeGreaterThanOrEqual(rates[i - 1]!);
    }
  });
});

describe('clampRateBp', () => {
  it('kẹp trần ở 9500 — không bao giờ chắc chắn 100%', () => {
    expect(clampRateBp(99_999)).toBe(CEIL_BP);
    expect(clampRateBp(9_500)).toBe(9_500);
    expect(clampRateBp(9_499)).toBe(9_499);
  });

  it('kẹp sàn ở 500 — không bao giờ khoá chết 0%', () => {
    expect(clampRateBp(0)).toBe(FLOOR_BP);
    expect(clampRateBp(-50)).toBe(FLOOR_BP);
    expect(clampRateBp(500)).toBe(500);
    expect(clampRateBp(501)).toBe(501);
  });
});

describe('attemptCapture', () => {
  it('trả blocked kèm lý do khi quái còn quá khỏe, và không gieo xúc xắc', () => {
    let called = false;
    const rng: Rng = { ...createRng(1), nextInt: () => { called = true; return 0; } };
    expect(attemptCapture(input({ hp: 900 }), rng)).toEqual({ outcome: 'blocked', reason: 'hp_too_high' });
    expect(called).toBe(false);
  });

  it('trả blocked với Boss cốt truyện', () => {
    expect(attemptCapture(input({ isStoryBoss: true, hp: 1 }), createRng(1))).toEqual({
      outcome: 'blocked',
      reason: 'story_boss',
    });
  });

  it('bắt trúng khi số gieo dưới tỉ lệ, kèm đúng rateBp', () => {
    expect(attemptCapture(input({ rarity: 'hiem', hp: 250 }), atRng(1_899))).toEqual({
      outcome: 'caught',
      rateBp: 1_900,
    });
  });

  it('bắt hụt thì quái CUỒNG NỘ 3 giây chứ không biến mất', () => {
    expect(attemptCapture(input({ rarity: 'hiem', hp: 250 }), atRng(1_900))).toEqual({
      outcome: 'escaped',
      rateBp: 1_900,
      enrageMs: ENRAGE_MS,
    });
    expect(ENRAGE_MS).toBe(3_000);
  });
});
