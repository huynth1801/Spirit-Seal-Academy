import type { BondTierId, Companion } from './types';

/** Độ thân thiết — docs/02-gameplay.md §5. */

export const BOND_MIN = 0;
export const BOND_MAX = 200;

/** Cận dưới của từng mốc. Thứ tự giảm dần để `bondTierOf` quét từ cao xuống. */
export const BOND_TIER_FLOORS: ReadonlyArray<readonly [BondTierId, number]> = [
  ['huyet_an', 120],
  ['dong_dieu', 70],
  ['quen_thuoc', 30],
  ['canh_giac', 0],
];

export function bondTierOf(bond: number): BondTierId {
  for (const [tier, floor] of BOND_TIER_FLOORS) {
    if (bond >= floor) return tier;
  }
  return 'canh_giac';
}

/** Cận dưới của mốc mà `bond` đang nằm trong — dùng làm sàn chống tụt. */
export function tierFloor(bond: number): number {
  for (const [, floor] of BOND_TIER_FLOORS) {
    if (bond >= floor) return floor;
  }
  return BOND_MIN;
}

export const BOND_EVENTS = {
  cleared_stage: { points: 2, perRunCap: Number.POSITIVE_INFINITY },
  defeated_elite: { points: 5, perRunCap: Number.POSITIVE_INFINITY },
  fed_matching_food: { points: 8, perRunCap: 1 },
  fed_favourite_food: { points: 15, perRunCap: 1 },
  saved_owner: { points: 10, perRunCap: 2 },
  knocked_out: { points: -3, perRunCap: Number.POSITIVE_INFINITY },
} as const satisfies Record<string, { points: number; perRunCap: number }>;

export type BondEventId = keyof typeof BOND_EVENTS;

/** Đếm số lần mỗi sự kiện đã dùng trong lượt chơi hiện tại — chặn farm cho ăn. */
export type BondLedger = Readonly<Partial<Record<BondEventId, number>>>;

export const EMPTY_LEDGER: BondLedger = {};

/** Cho ăn dùng chung quota: ăn món hợp hệ rồi thì không ăn thêm món khoái khẩu nữa. */
const FEEDING_EVENTS: ReadonlySet<BondEventId> = new Set(['fed_matching_food', 'fed_favourite_food']);

function usedCount(ledger: BondLedger, event: BondEventId): number {
  if (!FEEDING_EVENTS.has(event)) return ledger[event] ?? 0;
  let total = 0;
  for (const e of FEEDING_EVENTS) total += ledger[e] ?? 0;
  return total;
}

/**
 * Cộng/trừ Bond. Bond KHÔNG BAO GIỜ tụt xuống dưới mốc đã từng đạt —
 * người chơi casual bỏ game vì mất tiến độ, không phải vì game dễ (docs/02 §5.2).
 */
export function applyBond(companion: Companion, delta: number): Companion {
  if (!Number.isFinite(delta)) {
    throw new Error(`applyBond: delta phải là số hữu hạn, nhận "${String(delta)}"`);
  }
  const raw = companion.bond + delta;
  const bond = Math.max(companion.bondFloor, Math.min(BOND_MAX, Math.round(raw)));
  return { ...companion, bond, bondFloor: Math.max(companion.bondFloor, tierFloor(bond)) };
}

export interface BondEventResult {
  readonly companion: Companion;
  readonly ledger: BondLedger;
  /** false khi sự kiện bị chặn bởi trần mỗi lượt chơi. */
  readonly applied: boolean;
  /** Mốc mới, chỉ khác null khi vừa lên mốc. */
  readonly tierUp: BondTierId | null;
}

export function applyBondEvent(
  companion: Companion,
  event: BondEventId,
  ledger: BondLedger = EMPTY_LEDGER,
): BondEventResult {
  const { points, perRunCap } = BOND_EVENTS[event];
  if (usedCount(ledger, event) >= perRunCap) {
    return { companion, ledger, applied: false, tierUp: null };
  }

  const before = bondTierOf(companion.bond);
  const next = applyBond(companion, points);
  const after = bondTierOf(next.bond);

  return {
    companion: next,
    ledger: { ...ledger, [event]: (ledger[event] ?? 0) + 1 },
    applied: true,
    tierUp: after === before ? null : after,
  };
}

/** Quyền lợi gameplay theo mốc — docs/02 §5. */
export interface BondPerks {
  readonly ignoreOrderChanceBp: number;
  readonly autoPickup: boolean;
  readonly secondarySkillCooldownReductionBp: number;
  readonly resonanceStrike: boolean;
  readonly healPerWave: boolean;
  readonly stunImmunityPerBattle: number;
}

export function bondPerks(bond: number): BondPerks {
  const tier = bondTierOf(bond);
  return {
    ignoreOrderChanceBp: tier === 'canh_giac' ? 1_500 : 0,
    autoPickup: tier !== 'canh_giac',
    secondarySkillCooldownReductionBp: tier === 'canh_giac' ? 0 : 1_000,
    resonanceStrike: tier === 'dong_dieu' || tier === 'huyet_an',
    healPerWave: tier === 'dong_dieu' || tier === 'huyet_an',
    stunImmunityPerBattle: tier === 'huyet_an' ? 1 : 0,
  };
}
