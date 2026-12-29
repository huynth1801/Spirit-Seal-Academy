import { describe, expect, it } from 'vitest';
import {
  applyPartyBondEvent,
  addItem,
  createNewGame,
  hasSeen,
  isMapId,
  itemCount,
  MAP_IDS,
  markBossCleared,
  markRescued,
  markSeen,
  PARTY_LIMIT,
  recruitCompanion,
  setObjective,
  unlockBranch,
  unlockFeature,
  unlockMap,
  type GameState,
} from './progression';
import type { Companion } from './types';

const comp = (id: string): Companion => ({
  instanceId: id,
  monsterId: 'cuong_thu',
  nickname: null,
  element: 'none',
  level: 1,
  bond: 0,
  bondFloor: 0,
});

describe('createNewGame', () => {
  it('chỉ mở Map 0, bốn map còn lại khoá', () => {
    const s = createNewGame(1);
    expect(s.maps.map0_truong_hoc.unlocked).toBe(true);
    expect(s.maps.map1_rung_tap_su.unlocked).toBe(false);
    expect(s.maps.map2_vach_da.unlocked).toBe(false);
    expect(s.maps.map3_mat_that.unlocked).toBe(false);
    expect(s.maps.map4_dinh_phong_an.unlocked).toBe(false);
  });

  it('khai báo đủ 5 map, không thiếu map nào', () => {
    expect(Object.keys(createNewGame(1).maps).sort()).toEqual([...MAP_IDS].sort());
  });

  it('bắt đầu với 3 Ngọc Thường, chưa có đồng hành, chưa mở nhánh kỹ năng', () => {
    const s = createNewGame(7);
    expect(itemCount(s, 'ngoc_thuong')).toBe(3);
    expect(s.party).toEqual([]);
    expect(s.stable).toEqual([]);
    expect(s.unlockedBranches).toEqual([]);
    expect(s.playerLevel).toBe(1);
  });

  it('giữ nguyên seed để tái hiện được ván chơi', () => {
    expect(createNewGame(20261228).runSeed).toBe(20261228);
  });

  it.each([1.5, Number.NaN, Number.POSITIVE_INFINITY])('từ chối seed không nguyên: %s', (seed) => {
    expect(() => createNewGame(seed)).toThrow(/runSeed phải là số nguyên/);
  });
});

describe('isMapId', () => {
  it.each(MAP_IDS)('nhận "%s"', (id) => { expect(isMapId(id)).toBe(true); });

  it.each(['map9_khong_co', '', 'MAP1_RUNG_TAP_SU'])('từ chối "%s"', (id) => {
    expect(isMapId(id)).toBe(false);
  });
});

describe('mở khoá map', () => {
  it('unlockMap chỉ đụng đúng map được chỉ định', () => {
    const s = unlockMap(createNewGame(1), 'map2_vach_da');
    expect(s.maps.map2_vach_da.unlocked).toBe(true);
    expect(s.maps.map3_mat_that.unlocked).toBe(false);
  });

  it('markRescued bật cả cờ cứu VÀ cờ Elite — cứu xong map mới có Elite', () => {
    const s = markRescued(createNewGame(1), 'map1_rung_tap_su');
    expect(s.maps.map1_rung_tap_su.rescued).toBe(true);
    expect(s.maps.map1_rung_tap_su.eliteSpawned).toBe(true);
  });

  it('markBossCleared không động tới cờ cứu', () => {
    const s = markBossCleared(createNewGame(1), 'map1_rung_tap_su');
    expect(s.maps.map1_rung_tap_su.clearedBoss).toBe(true);
    expect(s.maps.map1_rung_tap_su.rescued).toBe(false);
  });

  it('không mutate state cũ', () => {
    const before = createNewGame(1);
    unlockMap(before, 'map1_rung_tap_su');
    expect(before.maps.map1_rung_tap_su.unlocked).toBe(false);
  });
});

describe('mở khoá nhánh / tính năng', () => {
  it('unlockBranch thêm nhánh, gọi lại không nhân đôi', () => {
    const once = unlockBranch(createNewGame(1), 'fire');
    const twice = unlockBranch(once, 'fire');
    expect(twice.unlockedBranches).toEqual(['fire']);
  });

  it('giữ nguyên thứ tự mở nhánh', () => {
    let s = createNewGame(1);
    s = unlockBranch(s, 'fire');
    s = unlockBranch(s, 'thunder');
    s = unlockBranch(s, 'wind');
    expect(s.unlockedBranches).toEqual(['fire', 'thunder', 'wind']);
  });

  it('unlockFeature cũng chống trùng', () => {
    const s = unlockFeature(unlockFeature(createNewGame(1), 'awakening'), 'awakening');
    expect(s.unlockedFeatures).toEqual(['awakening']);
  });
});

describe('markSeen / hasSeen', () => {
  it('đánh dấu rồi thì tra ra true, chưa đánh dấu thì false', () => {
    const s = markSeen(createNewGame(1), 'tutorial:jump');
    expect(hasSeen(s, 'tutorial:jump')).toBe(true);
    expect(hasSeen(s, 'tutorial:attack')).toBe(false);
  });

  it('đánh dấu hai lần không sinh bản ghi trùng', () => {
    const s = markSeen(markSeen(createNewGame(1), 'x'), 'x');
    expect(s.seen).toEqual(['x']);
  });
});

describe('setObjective', () => {
  it('đặt và xoá được mục tiêu hiện tại', () => {
    const s = setObjective(createNewGame(1), 'Phá 2 cột ấn');
    expect(s.currentObjective).toBe('Phá 2 cột ấn');
    expect(setObjective(s, null).currentObjective).toBeNull();
  });
});

describe('recruitCompanion', () => {
  it('con đầu và con thứ hai vào thẳng đội', () => {
    const r1 = recruitCompanion(createNewGame(1), comp('a'));
    const r2 = recruitCompanion(r1.state, comp('b'));
    expect(r2.sentToStable).toBe(false);
    expect(r2.state.party.map((c) => c.instanceId)).toEqual(['a', 'b']);
    expect(r2.state.stable).toEqual([]);
  });

  it('đội đầy (2 con) thì con thứ ba về Chuồng chứ KHÔNG bị từ chối', () => {
    let s = createNewGame(1);
    for (const id of ['a', 'b']) s = recruitCompanion(s, comp(id)).state;
    const r3 = recruitCompanion(s, comp('c'));
    expect(r3.sentToStable).toBe(true);
    expect(r3.state.party).toHaveLength(PARTY_LIMIT);
    expect(r3.state.stable.map((c) => c.instanceId)).toEqual(['c']);
  });

  it('Chuồng không giới hạn — 5 con thừa đều vào được', () => {
    let s = createNewGame(1);
    for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) s = recruitCompanion(s, comp(id)).state;
    expect(s.party).toHaveLength(2);
    expect(s.stable).toHaveLength(5);
  });

  it('PARTY_LIMIT đúng bằng 2 như docs/02 §4.5', () => {
    expect(PARTY_LIMIT).toBe(2);
  });
});

describe('addItem / itemCount', () => {
  it('cộng vào mục đã có', () => {
    expect(itemCount(addItem(createNewGame(1), 'ngoc_thuong', 2), 'ngoc_thuong')).toBe(5);
  });

  it('tạo mục mới khi chưa có', () => {
    expect(itemCount(addItem(createNewGame(1), 'nanh_cuong_thu', 4), 'nanh_cuong_thu')).toBe(4);
  });

  it('trừ được về đúng 0', () => {
    expect(itemCount(addItem(createNewGame(1), 'ngoc_thuong', -3), 'ngoc_thuong')).toBe(0);
  });

  it('trừ quá số đang có thì ném lỗi, không để âm kho', () => {
    expect(() => addItem(createNewGame(1), 'ngoc_thuong', -4)).toThrow(/không đủ/);
  });

  it('trừ món chưa từng có cũng ném lỗi', () => {
    expect(() => addItem(createNewGame(1), 'khong_co', -1)).toThrow(/không đủ/);
  });

  it('itemCount trả 0 cho món chưa có, không phải undefined', () => {
    expect(itemCount(createNewGame(1), 'chua_co')).toBe(0);
  });

  it.each([1.5, Number.NaN])('từ chối qty không nguyên: %s', (qty) => {
    expect(() => addItem(createNewGame(1), 'ngoc_thuong', qty)).toThrow(/qty phải là số nguyên/);
  });
});

describe('applyPartyBondEvent', () => {
  const makeCompanion = (id: string, bond = 0): Companion => ({
    instanceId: id,
    monsterId: 'cuong_thu',
    nickname: null,
    element: 'hoa',
    level: 1,
    bond,
    bondFloor: 0,
  });

  const withParty = (...party: Companion[]): GameState => ({
    ...createNewGame(1),
    party,
  });

  it('đội rỗng thì không có gì xảy ra, state giữ nguyên', () => {
    const s = createNewGame(1);
    const r = applyPartyBondEvent(s, 'cleared_stage');
    expect(r.state).toBe(s);
    expect(r.pointsApplied).toBe(0);
    expect(r.tierUps).toEqual([]);
  });

  it('cộng đúng số điểm của docs/02 §5.2 cho qua màn', () => {
    const r = applyPartyBondEvent(withParty(makeCompanion('a')), 'cleared_stage');
    expect(r.pointsApplied).toBe(2);
    expect(r.state.party[0]?.bond).toBe(2);
  });

  it('CẢ ĐỘI cùng được cộng, không chỉ con đầu', () => {
    const r = applyPartyBondEvent(
      withParty(makeCompanion('a'), makeCompanion('b')),
      'defeated_elite',
    );
    expect(r.state.party.map((c) => c.bond)).toEqual([5, 5]);
  });

  it('quái gửi ở Chuồng KHÔNG được cộng — nó không ra trận', () => {
    const s: GameState = { ...withParty(makeCompanion('a')), stable: [makeCompanion('z')] };
    const r = applyPartyBondEvent(s, 'defeated_elite');
    expect(r.state.party[0]?.bond).toBe(5);
    expect(r.state.stable[0]?.bond).toBe(0);
  });

  it('hạn ngạch cho ăn dùng chung cả lượt — không farm được bằng cách gọi lại', () => {
    let s = withParty(makeCompanion('a'));
    const first = applyPartyBondEvent(s, 'fed_matching_food');
    expect(first.pointsApplied).toBe(8);
    s = first.state;

    const second = applyPartyBondEvent(s, 'fed_matching_food');
    expect(second.pointsApplied).toBe(0);
    expect(second.state.party[0]?.bond).toBe(8);
  });

  it('ăn món hợp hệ rồi thì món khoái khẩu cũng hết quota (quota dùng chung)', () => {
    const first = applyPartyBondEvent(withParty(makeCompanion('a')), 'fed_matching_food');
    const second = applyPartyBondEvent(first.state, 'fed_favourite_food');
    expect(second.pointsApplied).toBe(0);
  });

  it('qua màn KHÔNG bị chặn hạn ngạch — gọi nhiều lần vẫn cộng', () => {
    let s = withParty(makeCompanion('a'));
    for (let i = 0; i < 3; i += 1) s = applyPartyBondEvent(s, 'cleared_stage').state;
    expect(s.party[0]?.bond).toBe(6);
  });

  it('gục ngã thì TRỪ điểm', () => {
    const start = withParty(makeCompanion('a', 20));
    const r = applyPartyBondEvent(start, 'knocked_out');
    expect(r.pointsApplied).toBe(-3);
    expect(r.state.party[0]?.bond).toBe(17);
  });

  it('gục ngã KHÔNG kéo tụt dưới mốc đã đạt — luật phanh bondFloor', () => {
    // bond 30 = vừa chạm mốc "quen_thuoc"; phanh giữ không cho rơi lại Cảnh Giác
    const atFloor: Companion = { ...makeCompanion('a', 30), bondFloor: 30 };
    const r = applyPartyBondEvent(withParty(atFloor), 'knocked_out');
    expect(r.state.party[0]?.bond).toBe(30);
  });

  it('báo đúng con nào vừa lên mốc', () => {
    // 28 + 2 = 30 -> chạm mốc quen_thuoc
    const r = applyPartyBondEvent(withParty(makeCompanion('a', 28)), 'cleared_stage');
    expect(r.tierUps).toEqual([{ instanceId: 'a', monsterId: 'cuong_thu', tier: 'quen_thuoc' }]);
  });

  it('chưa đủ điểm lên mốc thì không báo gì', () => {
    const r = applyPartyBondEvent(withParty(makeCompanion('a', 10)), 'cleared_stage');
    expect(r.tierUps).toEqual([]);
  });

  it('chỉ báo con thật sự lên mốc, không báo cả đội', () => {
    const r = applyPartyBondEvent(
      withParty(makeCompanion('a', 28), makeCompanion('b', 0)),
      'cleared_stage',
    );
    expect(r.tierUps.map((t) => t.instanceId)).toEqual(['a']);
  });

  it('không sửa state cũ (hàm thuần)', () => {
    const before = withParty(makeCompanion('a'));
    applyPartyBondEvent(before, 'cleared_stage');
    expect(before.party[0]?.bond).toBe(0);
  });

  it('sổ hạn ngạch được ghi vào state để lưu lại', () => {
    const r = applyPartyBondEvent(withParty(makeCompanion('a')), 'fed_favourite_food');
    expect(r.state.bondLedger.fed_favourite_food).toBe(1);
  });
});
