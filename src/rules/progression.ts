import type { Companion, MapState, SkillBranchId } from './types';
import { EMPTY_LEDGER, applyBondEvent, type BondEventId, type BondLedger } from './bond';
import type { BondTierId } from './types';

/** Trạng thái ván chơi. Toàn bộ là readonly — mọi thay đổi trả về object mới. */

export const MAP_IDS = [
  'map0_truong_hoc',
  'map1_rung_tap_su',
  'map2_vach_da',
  'map3_mat_that',
  'map4_dinh_phong_an',
] as const;
export type MapId = (typeof MAP_IDS)[number];

export const isMapId = (v: string): v is MapId => (MAP_IDS as readonly string[]).includes(v);

/** Tối đa 2 đồng hành ra trận — docs/02 §4.5. */
export const PARTY_LIMIT = 2;

export const LOCKED_MAP: MapState = {
  unlocked: false,
  rescued: false,
  clearedBoss: false,
  eliteSpawned: false,
};

export interface GameState {
  readonly runSeed: number;
  /**
   * Số lần đã vào màn trong ván này. Chỉ có một việc: làm chuỗi ngẫu nhiên
   * KHÁC ĐI sau mỗi lần thử lại.
   *
   * Không có nó thì RNG gieo lại từ đúng `runSeed` mỗi lần dựng màn, nên chết
   * rồi vào lại là lặp y hệt chuỗi số cũ — cú ném ngọc hụt sẽ hụt lại mãi mãi,
   * và cơ chế bắt quái mất sạch tính may rủi.
   */
  readonly runAttempt: number;
  readonly playerLevel: number;
  readonly playerExp: number;
  readonly maps: Readonly<Record<MapId, MapState>>;
  readonly unlockedBranches: readonly SkillBranchId[];
  /**
   * Node kỹ năng đã mở (`H1`, `L6`...). Mã game hỏi `hasNode(state, 'L6')` —
   * chính mã node LÀ giao kèo giữa `data/skills.json` và gameplay.
   */
  readonly unlockedNodes: readonly string[];
  readonly unlockedFeatures: readonly string[];
  readonly tamableElements: readonly string[];
  /** Đồng hành đang ra trận, tối đa PARTY_LIMIT. */
  readonly party: readonly Companion[];
  /** Đồng hành gửi ở Chuồng — không giới hạn số lượng. */
  readonly stable: readonly Companion[];
  readonly inventory: Readonly<Record<string, number>>;
  /** Cờ đánh dấu đã xem (tutorial, hint, scene) — để không dạy lại. */
  readonly seen: readonly string[];
  readonly currentObjective: string | null;
  /** Sổ hạn ngạch Bond của lượt chơi hiện tại — chặn farm cho ăn (docs/02 §5.2). */
  readonly bondLedger: BondLedger;
}

export function createNewGame(runSeed: number): GameState {
  if (!Number.isInteger(runSeed)) {
    throw new Error(`createNewGame: runSeed phải là số nguyên, nhận "${String(runSeed)}"`);
  }
  const maps = Object.fromEntries(MAP_IDS.map((id) => [id, LOCKED_MAP])) as Record<MapId, MapState>;
  return {
    runSeed,
    runAttempt: 0,
    playerLevel: 1,
    playerExp: 0,
    maps: { ...maps, map0_truong_hoc: { ...LOCKED_MAP, unlocked: true } },
    unlockedBranches: [],
    unlockedNodes: [],
    unlockedFeatures: [],
    tamableElements: ['hoa', 'phong', 'none'],
    party: [],
    stable: [],
    inventory: { ngoc_thuong: 3 },
    seen: [],
    currentObjective: null,
    bondLedger: EMPTY_LEDGER,
  };
}

function patchMap(s: GameState, id: MapId, patch: Partial<MapState>): GameState {
  return { ...s, maps: { ...s.maps, [id]: { ...s.maps[id], ...patch } } };
}

export const unlockMap = (s: GameState, id: MapId): GameState => patchMap(s, id, { unlocked: true });

/** Cứu xong tiền bối: map đổi địa hình/NPC, và Elite bắt đầu xuất hiện. */
export const markRescued = (s: GameState, id: MapId): GameState =>
  patchMap(s, id, { rescued: true, eliteSpawned: true });

export const markBossCleared = (s: GameState, id: MapId): GameState =>
  patchMap(s, id, { clearedBoss: true });

function addUnique<T>(list: readonly T[], value: T): readonly T[] {
  return list.includes(value) ? list : [...list, value];
}

export const unlockBranch = (s: GameState, b: SkillBranchId): GameState => ({
  ...s,
  unlockedBranches: addUnique(s.unlockedBranches, b),
});

export const unlockFeature = (s: GameState, f: string): GameState => ({
  ...s,
  unlockedFeatures: addUnique(s.unlockedFeatures, f),
});

export const allowTaming = (s: GameState, element: string): GameState => ({
  ...s,
  tamableElements: addUnique(s.tamableElements, element),
});

export const markSeen = (s: GameState, key: string): GameState => ({ ...s, seen: addUnique(s.seen, key) });

/** Vào màn một lần nữa: nhích bộ đếm để RNG của lần này khác lần trước. */
export const nextRunAttempt = (s: GameState): GameState => ({
  ...s,
  runAttempt: s.runAttempt + 1,
});

/**
 * Nhãn gieo RNG cho một lần vào màn. Gộp map + số lần vào nên hai màn khác
 * nhau không dùng chung chuỗi, và cùng một màn vào lại cũng không lặp.
 */
export const rngLabel = (s: GameState, mapId: MapId): string =>
  `${mapId}:${String(s.runAttempt)}`;

export const hasSeen = (s: GameState, key: string): boolean => s.seen.includes(key);

export const setObjective = (s: GameState, objective: string | null): GameState => ({
  ...s,
  currentObjective: objective,
});

export interface RecruitResult {
  readonly state: GameState;
  /** true khi đội đã đầy nên con mới bị gửi thẳng về Chuồng. */
  readonly sentToStable: boolean;
}

/** Thêm đồng hành mới bắt được. Đội đầy thì gửi Chuồng chứ không từ chối. */
export function recruitCompanion(s: GameState, c: Companion): RecruitResult {
  if (s.party.length >= PARTY_LIMIT) {
    return { state: { ...s, stable: [...s.stable, c] }, sentToStable: true };
  }
  return { state: { ...s, party: [...s.party, c] }, sentToStable: false };
}

export function addItem(s: GameState, itemId: string, qty: number): GameState {
  if (!Number.isInteger(qty)) {
    throw new Error(`addItem: qty phải là số nguyên, nhận "${String(qty)}"`);
  }
  const next = (s.inventory[itemId] ?? 0) + qty;
  if (next < 0) throw new Error(`addItem: "${itemId}" không đủ (còn ${s.inventory[itemId] ?? 0}, cần ${-qty})`);
  return { ...s, inventory: { ...s.inventory, [itemId]: next } };
}

export const itemCount = (s: GameState, itemId: string): number => s.inventory[itemId] ?? 0;

/** Một mốc Bond vừa lên của một con đồng hành — dùng để báo cho người chơi. */
export interface BondTierUp {
  readonly instanceId: string;
  readonly monsterId: string;
  readonly tier: BondTierId;
}

export interface PartyBondResult {
  readonly state: GameState;
  /** Số điểm Bond thực sự đã cộng (0 nếu hạn ngạch đã hết). */
  readonly pointsApplied: number;
  readonly tierUps: readonly BondTierUp[];
}

/**
 * Áp một sự kiện Bond lên TOÀN ĐỘI. Sổ hạn ngạch dùng chung cho cả lượt chơi,
 * nên "cho ăn" không thể farm bằng cách đổi con.
 *
 * Quái gửi ở Chuồng KHÔNG được cộng: nó không ra trận thì không chia sẻ trải
 * nghiệm nào với người chơi — đó là ý nghĩa của Bond.
 */
export function applyPartyBondEvent(s: GameState, event: BondEventId): PartyBondResult {
  if (s.party.length === 0) return { state: s, pointsApplied: 0, tierUps: [] };

  // Hạn ngạch tính MỘT lần cho cả đội: thử trên con đầu để biết có còn quota không.
  const first = s.party[0];
  if (first === undefined) return { state: s, pointsApplied: 0, tierUps: [] };
  const probe = applyBondEvent(first, event, s.bondLedger);
  if (!probe.applied) return { state: s, pointsApplied: 0, tierUps: [] };

  const tierUps: BondTierUp[] = [];
  const party = s.party.map((c) => {
    const r = applyBondEvent(c, event, s.bondLedger);
    if (r.tierUp !== null) {
      tierUps.push({ instanceId: c.instanceId, monsterId: c.monsterId, tier: r.tierUp });
    }
    return r.companion;
  });

  const pointsApplied = (party[0]?.bond ?? 0) - first.bond;
  return {
    state: { ...s, party, bondLedger: probe.ledger },
    pointsApplied,
    tierUps,
  };
}
