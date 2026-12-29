import type { GameState } from './progression';
import { addItem, itemCount } from './progression';
import type { SkillBranchId } from './types';

/**
 * Cây kỹ năng — 3 nhánh × 6 node (docs/02 §3).
 *
 * Luật thuần, test headless. KHÔNG nhập `src/data`: `src/data/schema.ts` đã nhập
 * ngược lại `src/rules`, nên nhập hai chiều là vòng tròn. Bảng node đi vào qua
 * tham số `SkillTree` — cũng chính là cách chữa gốc cho "hai nguồn sự thật"
 * (backlog B-33): dữ liệu ở `data/skills.json` làm chủ, mã chỉ nhận và áp luật.
 */

export interface SkillNodeDef {
  readonly id: string;
  readonly branch: SkillBranchId;
  readonly tier: 1 | 2;
  readonly starter: boolean;
  readonly shardCost: number;
  readonly requires: readonly string[];
}

export interface SkillTree {
  readonly byId: ReadonlyMap<string, SkillNodeDef>;
  /** Nhánh -> mã vật phẩm Mảnh dùng để mở node bậc 2. */
  readonly shardItem: Readonly<Record<SkillBranchId, string>>;
}

export function buildSkillTree(
  nodes: readonly SkillNodeDef[],
  shardItem: Readonly<Record<SkillBranchId, string>>,
): SkillTree {
  const byId = new Map<string, SkillNodeDef>();
  for (const n of nodes) {
    if (byId.has(n.id)) throw new Error(`buildSkillTree: id node trùng "${n.id}"`);
    byId.set(n.id, n);
  }
  return { byId, shardItem };
}

export const hasNode = (s: GameState, id: string): boolean => s.unlockedNodes.includes(id);

export type RefusalReason =
  | 'unknown-node'
  | 'already-unlocked'
  | 'branch-locked'
  | 'missing-prereq'
  | 'not-enough-shards';

export interface Refusal {
  readonly ok: false;
  readonly reason: RefusalReason;
  /** Thông tin kèm theo để lớp UI nói được câu có ích, không chỉ "không được". */
  readonly detail: string;
}

export type UnlockCheck = { readonly ok: true; readonly node: SkillNodeDef } | Refusal;

/**
 * Kiểm xem mở được node chưa. Trả LÝ DO khi không được — UI cần nói "thiếu 2
 * Mảnh Lôi" chứ không phải để nút xám câm lặng.
 */
export function canUnlockNode(tree: SkillTree, s: GameState, id: string): UnlockCheck {
  const node = tree.byId.get(id);
  if (node === undefined) return { ok: false, reason: 'unknown-node', detail: id };
  if (hasNode(s, id)) return { ok: false, reason: 'already-unlocked', detail: id };
  if (!s.unlockedBranches.includes(node.branch)) {
    return { ok: false, reason: 'branch-locked', detail: node.branch };
  }
  const missing = node.requires.filter((r) => !hasNode(s, r));
  if (missing.length > 0) {
    return { ok: false, reason: 'missing-prereq', detail: missing.join(', ') };
  }
  const item = tree.shardItem[node.branch];
  const have = itemCount(s, item);
  if (have < node.shardCost) {
    return { ok: false, reason: 'not-enough-shards', detail: `${item}: ${String(have)}/${String(node.shardCost)}` };
  }
  return { ok: true, node };
}

export class SkillUnlockError extends Error {
  readonly reason: RefusalReason;
  constructor(reason: RefusalReason, detail: string) {
    super(`Không mở được node (${reason}): ${detail}`);
    this.name = 'SkillUnlockError';
    this.reason = reason;
  }
}

/** Mở node, trừ Mảnh. Ném `SkillUnlockError` nếu chưa đủ điều kiện. */
export function unlockNode(tree: SkillTree, s: GameState, id: string): GameState {
  const check = canUnlockNode(tree, s, id);
  if (!check.ok) throw new SkillUnlockError(check.reason, check.detail);
  const paid =
    check.node.shardCost > 0
      ? addItem(s, tree.shardItem[check.node.branch], -check.node.shardCost)
      : s;
  return { ...paid, unlockedNodes: [...paid.unlockedNodes, id] };
}

/**
 * Cấp mọi node bậc 1 của các nhánh đã mở (docs/02 §3: "3 node Bậc 1 mở ngay khi
 * cứu tiền bối").
 *
 * Idempotent và tự chữa: gọi bao nhiêu lần cũng ra một kết quả, nên không cần
 * nối vào hệ sự kiện, và bản lưu cũ mở nhánh trước khi có cây kỹ năng vẫn được
 * bù node đúng lúc nạp. Trả về CHÍNH object cũ khi không có gì để thêm — để
 * nơi gọi so sánh tham chiếu mà biết có thay đổi hay không.
 */
export function syncTier1Nodes(tree: SkillTree, s: GameState): GameState {
  const add: string[] = [];
  for (const node of tree.byId.values()) {
    if (node.tier !== 1) continue;
    if (!s.unlockedBranches.includes(node.branch)) continue;
    if (hasNode(s, node.id) || add.includes(node.id)) continue;
    add.push(node.id);
  }
  if (add.length === 0) return s;
  return { ...s, unlockedNodes: [...s.unlockedNodes, ...add] };
}

/** Các node đang mở được NGAY bây giờ — dùng để tô sáng trong bảng kỹ năng. */
export function unlockableNodes(tree: SkillTree, s: GameState): readonly string[] {
  const out: string[] = [];
  for (const id of tree.byId.keys()) {
    if (canUnlockNode(tree, s, id).ok) out.push(id);
  }
  return out;
}
