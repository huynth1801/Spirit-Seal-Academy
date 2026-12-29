/** Kiểu dùng chung cho lớp luật chơi. Không import Phaser ở bất kỳ đâu trong `src/rules/`. */

/** Basis point — phần vạn. 10_000 bp = 100%. Toàn bộ xác suất tính bằng số nguyên bp. */
export const BP = 10_000;

/** Nhãn kiểu để không lẫn bp với số thường khi truyền tham số. */
export type Bp = number & { readonly __brand: 'Bp' };

export const asBp = (n: number): Bp => n as Bp;

export const ELEMENTS = ['hoa', 'phong', 'loi', 'am', 'none'] as const;
export type ElementId = (typeof ELEMENTS)[number];

export const RARITIES = ['thuong', 'tinh_anh', 'hiem', 'du_anh'] as const;
export type RarityId = (typeof RARITIES)[number];

export const GEMS = ['ngoc_thuong', 'ngoc_tinh_anh', 'an_phong_he'] as const;
export type GemId = (typeof GEMS)[number];

export const BOND_TIERS = ['canh_giac', 'quen_thuoc', 'dong_dieu', 'huyet_an'] as const;
export type BondTierId = (typeof BOND_TIERS)[number];

export const SKILL_BRANCHES = ['fire', 'wind', 'thunder'] as const;
export type SkillBranchId = (typeof SKILL_BRANCHES)[number];

/** Trạng thái bất lợi đang dính trên quái, ảnh hưởng tới tỉ lệ bắt. */
export interface EnemyStatus {
  readonly stunned: boolean;
  readonly rooted: boolean;
  readonly slowed: boolean;
}

export const NO_STATUS: EnemyStatus = { stunned: false, rooted: false, slowed: false };

/** Trạng thái một map, lưu riêng từng map (docs/03 §Map Farm). */
export interface MapState {
  readonly unlocked: boolean;
  readonly rescued: boolean;
  readonly clearedBoss: boolean;
  readonly eliteSpawned: boolean;
}

export interface Companion {
  readonly instanceId: string;
  readonly monsterId: string;
  readonly nickname: string | null;
  readonly element: ElementId;
  readonly level: number;
  readonly bond: number;
  /** Sàn Bond: mốc cao nhất từng đạt. Bond không bao giờ tụt xuống dưới giá trị này. */
  readonly bondFloor: number;
}

export type ElementGuard<T extends string> = (value: string) => value is T;

const makeGuard = <T extends string>(allowed: readonly T[]): ElementGuard<T> =>
  (value: string): value is T => (allowed as readonly string[]).includes(value);

export const isElementId = makeGuard(ELEMENTS);
export const isRarityId = makeGuard(RARITIES);
export const isGemId = makeGuard(GEMS);
export const isSkillBranchId = makeGuard(SKILL_BRANCHES);
