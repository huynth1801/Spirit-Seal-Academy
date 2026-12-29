import { describe, expect, it } from 'vitest';
import { addItem, createNewGame, unlockBranch, type GameState } from './progression';
import {
  buildSkillTree,
  canUnlockNode,
  hasNode,
  SkillUnlockError,
  syncTier1Nodes,
  unlockableNodes,
  unlockNode,
  type SkillNodeDef,
} from './skills';

/**
 * Bảng node dựng tay, KHÔNG đọc `data/skills.json`: luật phải đúng với mọi hình
 * dạng cây, không chỉ với cây hiện tại. Phần khớp luật với dữ liệu thật nằm ở
 * `src/data/schema.test.ts`.
 */
const NODES: readonly SkillNodeDef[] = [
  { id: 'H1', branch: 'fire', tier: 1, starter: true, shardCost: 0, requires: [] },
  { id: 'H2', branch: 'fire', tier: 1, starter: false, shardCost: 0, requires: [] },
  { id: 'H4', branch: 'fire', tier: 2, starter: false, shardCost: 3, requires: ['H2'] },
  { id: 'H6', branch: 'fire', tier: 2, starter: false, shardCost: 5, requires: ['H1', 'H4'] },
  { id: 'L1', branch: 'thunder', tier: 1, starter: true, shardCost: 0, requires: [] },
  { id: 'L6', branch: 'thunder', tier: 2, starter: false, shardCost: 5, requires: ['L1'] },
];
const SHARDS = { fire: 'manh_hoa', wind: 'manh_phong', thunder: 'manh_loi' } as const;
const tree = buildSkillTree(NODES, SHARDS);

const newGame = (): GameState => createNewGame(1);
/** Ván đã mở nhánh Hoả + đủ Mảnh — điểm xuất phát của phần lớn bài kiểm. */
const fireReady = (shards = 10): GameState =>
  syncTier1Nodes(tree, addItem(unlockBranch(newGame(), 'fire'), 'manh_hoa', shards));

describe('buildSkillTree', () => {
  it('lập index theo id, giữ đủ số node', () => {
    expect(tree.byId.size).toBe(NODES.length);
    expect(tree.byId.get('H4')?.shardCost).toBe(3);
  });

  it('id trùng thì ném lỗi ngay lúc dựng, không âm thầm ghi đè', () => {
    const dup = [...NODES, { ...NODES[0] } as SkillNodeDef];
    expect(() => buildSkillTree(dup, SHARDS)).toThrow(/trùng "H1"/);
  });

  it('bảng rỗng vẫn dựng được (cây chưa khai báo node nào)', () => {
    expect(buildSkillTree([], SHARDS).byId.size).toBe(0);
  });
});

describe('hasNode', () => {
  it('ván mới chưa có node nào', () => {
    expect(hasNode(newGame(), 'H1')).toBe(false);
  });

  it('id không tồn tại cũng chỉ trả false, không ném', () => {
    expect(hasNode(newGame(), 'KHONG_CO')).toBe(false);
  });
});

describe('canUnlockNode — từng lý do từ chối', () => {
  it('node không tồn tại', () => {
    const r = canUnlockNode(tree, fireReady(), 'ZZ9');
    expect(r).toEqual({ ok: false, reason: 'unknown-node', detail: 'ZZ9' });
  });

  it('nhánh chưa mở — chặn TRƯỚC khi xét Mảnh', () => {
    const giàu = addItem(newGame(), 'manh_hoa', 99);
    expect(canUnlockNode(tree, giàu, 'H4')).toEqual({
      ok: false, reason: 'branch-locked', detail: 'fire',
    });
  });

  it('đã mở rồi thì không mở lại', () => {
    const s = fireReady();
    expect(canUnlockNode(tree, s, 'H1')).toEqual({
      ok: false, reason: 'already-unlocked', detail: 'H1',
    });
  });

  it('thiếu điều kiện tiên quyết, và NÊU TÊN node còn thiếu', () => {
    const s = fireReady();
    expect(canUnlockNode(tree, s, 'H6')).toEqual({
      ok: false, reason: 'missing-prereq', detail: 'H4',
    });
  });

  it('thiếu nhiều điều kiện thì liệt kê hết, không chỉ cái đầu', () => {
    const s = addItem(unlockBranch(newGame(), 'fire'), 'manh_hoa', 99); // KHÔNG sync bậc 1
    expect(canUnlockNode(tree, s, 'H6')).toEqual({
      ok: false, reason: 'missing-prereq', detail: 'H1, H4',
    });
  });

  it('thiếu Mảnh — báo rõ đang có bao nhiêu trên bao nhiêu', () => {
    const s = unlockNode(tree, fireReady(3), 'H4'); // tiêu hết 3
    expect(canUnlockNode(tree, s, 'H6')).toEqual({
      ok: false, reason: 'not-enough-shards', detail: 'manh_hoa: 0/5',
    });
  });

  it('đủ mọi điều kiện thì trả về chính node đó', () => {
    const r = canUnlockNode(tree, fireReady(), 'H4');
    expect(r.ok).toBe(true);
    expect(r.ok && r.node.id).toBe('H4');
  });

  it('đúng số Mảnh (biên dưới) vẫn mở được — không off-by-one', () => {
    expect(canUnlockNode(tree, fireReady(3), 'H4').ok).toBe(true);
  });

  it('thiếu đúng 1 Mảnh thì không', () => {
    expect(canUnlockNode(tree, fireReady(2), 'H4').ok).toBe(false);
  });
});

describe('unlockNode', () => {
  it('mở node bậc 2 thì TRỪ đúng số Mảnh', () => {
    const trước = fireReady(10);
    const sau = unlockNode(tree, trước, 'H4');
    expect(sau.inventory['manh_hoa']).toBe(7);
    expect(hasNode(sau, 'H4')).toBe(true);
  });

  it('node bậc 1 không tốn Mảnh', () => {
    const s = addItem(unlockBranch(newGame(), 'fire'), 'manh_hoa', 4);
    const sau = unlockNode(tree, s, 'H1');
    expect(sau.inventory['manh_hoa']).toBe(4);
  });

  it('không sửa state cũ (bất biến)', () => {
    const trước = fireReady(10);
    const chụp = JSON.stringify(trước);
    unlockNode(tree, trước, 'H4');
    expect(JSON.stringify(trước)).toBe(chụp);
  });

  it('chỉ chạm nhánh Mảnh của đúng hệ, không đụng Mảnh hệ khác', () => {
    const s = addItem(fireReady(10), 'manh_loi', 8);
    expect(unlockNode(tree, s, 'H4').inventory['manh_loi']).toBe(8);
  });

  it('chưa đủ điều kiện thì NÉM, kèm mã lý do máy đọc được', () => {
    try {
      unlockNode(tree, fireReady(), 'H6');
      expect.unreachable('đáng lẽ phải ném');
    } catch (e) {
      expect(e).toBeInstanceOf(SkillUnlockError);
      expect((e as SkillUnlockError).reason).toBe('missing-prereq');
    }
  });

  it('ném thì KHÔNG trừ Mảnh — không mất của mà chẳng được gì', () => {
    const trước = fireReady(10);
    expect(() => unlockNode(tree, trước, 'H6')).toThrow(SkillUnlockError);
    expect(trước.inventory['manh_hoa']).toBe(10);
  });

  it('mở hai lần liên tiếp thì lần hai bị chặn, không nhân đôi node', () => {
    const sau = unlockNode(tree, fireReady(10), 'H4');
    expect(() => unlockNode(tree, sau, 'H4')).toThrow(/already-unlocked/);
    expect(sau.unlockedNodes.filter((x) => x === 'H4')).toHaveLength(1);
  });

  it('mở được chuỗi dài đúng thứ tự tiên quyết', () => {
    let s = fireReady(10);
    s = unlockNode(tree, s, 'H4');
    s = unlockNode(tree, s, 'H6');
    expect(s.unlockedNodes).toEqual(expect.arrayContaining(['H1', 'H2', 'H4', 'H6']));
    expect(s.inventory['manh_hoa']).toBe(2); // 10 − 3 − 5
  });
});

describe('syncTier1Nodes', () => {
  it('nhánh chưa mở thì không cấp gì', () => {
    expect(syncTier1Nodes(tree, newGame()).unlockedNodes).toEqual([]);
  });

  it('mở nhánh Hoả thì cấp ĐÚNG node bậc 1 của Hoả, không đụng nhánh khác', () => {
    const s = syncTier1Nodes(tree, unlockBranch(newGame(), 'fire'));
    expect([...s.unlockedNodes].sort()).toEqual(['H1', 'H2']);
    expect(hasNode(s, 'L1')).toBe(false);
  });

  it('không bao giờ cấp node bậc 2', () => {
    const s = syncTier1Nodes(tree, unlockBranch(newGame(), 'fire'));
    expect(hasNode(s, 'H4')).toBe(false);
  });

  it('bù node cho bản lưu cũ đã mở nhánh từ trước khi có cây kỹ năng', () => {
    const cũ: GameState = { ...unlockBranch(newGame(), 'thunder'), unlockedNodes: [] };
    expect(syncTier1Nodes(tree, cũ).unlockedNodes).toEqual(['L1']);
  });

  it('idempotent: gọi lần hai trả về CHÍNH object cũ (không tạo rác)', () => {
    const một = syncTier1Nodes(tree, unlockBranch(newGame(), 'fire'));
    expect(syncTier1Nodes(tree, một)).toBe(một);
  });

  it('không nhân bản node đã có', () => {
    const s = syncTier1Nodes(tree, syncTier1Nodes(tree, unlockBranch(newGame(), 'fire')));
    expect(s.unlockedNodes.filter((x) => x === 'H1')).toHaveLength(1);
  });

  it('giữ nguyên node bậc 2 người chơi đã mua', () => {
    const s = unlockNode(tree, fireReady(10), 'H4');
    expect(hasNode(syncTier1Nodes(tree, s), 'H4')).toBe(true);
  });

  it('mở nhiều nhánh thì cấp bậc 1 của tất cả', () => {
    const hai = unlockBranch(unlockBranch(newGame(), 'fire'), 'thunder');
    expect([...syncTier1Nodes(tree, hai).unlockedNodes].sort()).toEqual(['H1', 'H2', 'L1']);
  });
});

describe('unlockableNodes', () => {
  it('ván mới: không mở được gì vì chưa có nhánh nào', () => {
    expect(unlockableNodes(tree, newGame())).toEqual([]);
  });

  it('chỉ liệt kê node đủ CẢ tiên quyết lẫn Mảnh', () => {
    expect(unlockableNodes(tree, fireReady(3))).toEqual(['H4']);
  });

  it('thiếu Mảnh thì danh sách rỗng dù tiên quyết đã đủ', () => {
    expect(unlockableNodes(tree, fireReady(0))).toEqual([]);
  });

  it('mở xong node thì nó rời danh sách, node kế tiếp hiện ra', () => {
    const sau = unlockNode(tree, fireReady(10), 'H4');
    expect(unlockableNodes(tree, sau)).toEqual(['H6']);
  });
});
