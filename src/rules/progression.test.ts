import { describe, expect, it } from 'vitest';
import {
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
