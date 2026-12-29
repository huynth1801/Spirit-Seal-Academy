import { describe, expect, it } from 'vitest';
import { applyTriggerEvents, parseTrigger } from './events';
import { createNewGame, hasSeen, itemCount, type GameState } from './progression';

const fresh = (): GameState => createNewGame(1);

describe('parseTrigger', () => {
  it('tách verb và target quanh dấu hai chấm đầu tiên', () => {
    expect(parseTrigger('unlock_map:map2_vach_da')).toEqual({ verb: 'unlock_map', target: 'map2_vach_da' });
  });

  it('không có dấu hai chấm thì target là null', () => {
    expect(parseTrigger('boss_start')).toEqual({ verb: 'boss_start', target: null });
  });

  it('target chứa dấu hai chấm thì giữ nguyên phần sau', () => {
    expect(parseTrigger('open_ui:stable:tab2')).toEqual({ verb: 'open_ui', target: 'stable:tab2' });
  });

  it('chuỗi rỗng không làm văng lỗi', () => {
    expect(parseTrigger('')).toEqual({ verb: '', target: null });
  });
});

describe('applyTriggerEvents — sự kiện đổi state', () => {
  it('unlock_map mở đúng map', () => {
    const r = applyTriggerEvents(fresh(), ['unlock_map:map2_vach_da']);
    expect(r.state.maps.map2_vach_da.unlocked).toBe(true);
    expect(r.unknown).toEqual([]);
  });

  it('unlock_map với map id lạ bị ghi vào unknown, KHÔNG văng lỗi', () => {
    const r = applyTriggerEvents(fresh(), ['unlock_map:map99_bia_dat']);
    expect(r.unknown).toEqual(['unlock_map:map99_bia_dat']);
    expect(r.state).toEqual(fresh());
  });

  it.each([
    ['unlock_skill_branch_fire', 'fire'],
    ['unlock_skill_branch_wind', 'wind'],
    ['unlock_skill_branch_thunder', 'thunder'],
  ])('%s mở nhánh %s', (raw, branch) => {
    expect(applyTriggerEvents(fresh(), [raw]).state.unlockedBranches).toEqual([branch]);
  });

  it('objective_set đặt mục tiêu hiện tại', () => {
    expect(applyTriggerEvents(fresh(), ['objective_set:Phá 2 cột ấn']).state.currentObjective).toBe('Phá 2 cột ấn');
  });

  it('unlock_feature tách danh sách nhiều tính năng ngăn cách bằng dấu phẩy', () => {
    const r = applyTriggerEvents(fresh(), ['unlock_feature:awakening,elite_rematch,hero_codex']);
    expect(r.state.unlockedFeatures).toEqual(['awakening', 'elite_rematch', 'hero_codex']);
  });

  it('unlock_feature cắt khoảng trắng thừa quanh từng tên', () => {
    expect(applyTriggerEvents(fresh(), ['unlock_feature:a , b']).state.unlockedFeatures).toEqual(['a', 'b']);
  });

  it('unlock_taming thêm hệ bắt được, giữ nguyên các hệ cũ', () => {
    const r = applyTriggerEvents(fresh(), ['unlock_taming:loi']);
    expect(r.state.tamableElements).toEqual(['hoa', 'phong', 'none', 'loi']);
  });

  it('tutorial_shown và hint_shown ghi cờ đã xem', () => {
    const r = applyTriggerEvents(fresh(), ['tutorial_shown:jump', 'hint_shown:wood_platform']);
    expect(hasSeen(r.state, 'tutorial_shown:jump')).toBe(true);
    expect(hasSeen(r.state, 'hint_shown:wood_platform')).toBe(true);
  });

  it('verb cần target mà thiếu target thì vào unknown', () => {
    const r = applyTriggerEvents(fresh(), ['unlock_feature', 'unlock_taming', 'tutorial_shown']);
    expect(r.unknown).toEqual(['unlock_feature', 'unlock_taming', 'tutorial_shown']);
  });

  it('boss_defeated đánh dấu Map 4 đã cứu VÀ đã hạ boss, đồng thời phát effect cho lớp render', () => {
    const r = applyTriggerEvents(fresh(), ['boss_defeated:da_anh']);
    expect(r.state.maps.map4_dinh_phong_an.clearedBoss).toBe(true);
    expect(r.state.maps.map4_dinh_phong_an.rescued).toBe(true);
    expect(r.effects).toEqual([{ verb: 'boss_defeated', target: 'da_anh' }]);
  });
});

describe('applyTriggerEvents — sự kiện chỉ là tín hiệu render', () => {
  it.each([
    'spawn_wave:2',
    'boss_start:lang_am',
    'boss_phase:2',
    'cage_break:hoa_lang',
    'enemy_enrage:cuong_thu',
    'return_to_hub',
    'open_ui:stable',
    'ending_tone:warm',
    'bond_tier:dong_dieu',
  ])('%s trả ra effect mà không đụng state', (raw) => {
    const r = applyTriggerEvents(fresh(), [raw]);
    expect(r.state).toEqual(fresh());
    expect(r.effects).toHaveLength(1);
    expect(r.unknown).toEqual([]);
  });
});

describe('applyTriggerEvents — tính bền', () => {
  it('verb hoàn toàn lạ KHÔNG làm sập game, chỉ bị liệt kê', () => {
    const r = applyTriggerEvents(fresh(), ['dieu_gi_do_la:xyz']);
    expect(r.unknown).toEqual(['dieu_gi_do_la:xyz']);
    expect(r.effects).toEqual([{ verb: 'dieu_gi_do_la', target: 'xyz' }]);
  });

  it('áp nhiều sự kiện theo thứ tự, state cộng dồn', () => {
    const r = applyTriggerEvents(fresh(), [
      'objective_set:Vào rừng',
      'unlock_map:map1_rung_tap_su',
      'unlock_skill_branch_fire',
      'spawn_wave:1',
    ]);
    expect(r.state.currentObjective).toBe('Vào rừng');
    expect(r.state.maps.map1_rung_tap_su.unlocked).toBe(true);
    expect(r.state.unlockedBranches).toEqual(['fire']);
    expect(r.effects).toEqual([{ verb: 'spawn_wave', target: '1' }]);
  });

  it('objective_set sau ghi đè objective_set trước', () => {
    const r = applyTriggerEvents(fresh(), ['objective_set:A', 'objective_set:B']);
    expect(r.state.currentObjective).toBe('B');
  });

  it('danh sách rỗng trả về state y nguyên', () => {
    const s = fresh();
    const r = applyTriggerEvents(s, []);
    expect(r.state).toBe(s);
    expect(r.effects).toEqual([]);
    expect(r.unknown).toEqual([]);
  });

  it('không sự kiện nào tự ý đụng vào kho đồ', () => {
    const r = applyTriggerEvents(fresh(), ['unlock_map:map1_rung_tap_su', 'boss_start:lang_am']);
    expect(itemCount(r.state, 'ngoc_thuong')).toBe(3);
  });
});
