import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ContentError, getMonster, getScene, loadContent, portraitTintOf, resetContentCache } from './load';

describe('loadContent', () => {
  it('nạp được toàn bộ nội dung thật mà không ném lỗi', () => {
    expect(() => loadContent()).not.toThrow();
  });

  it('gom đủ 13 quái và 18 scene thoại', () => {
    const c = loadContent();
    expect(c.monsters.monsters).toHaveLength(13);
    expect(c.scenes.size).toBe(18);
  });

  it('nạp cây kỹ năng 18 node và lập index theo id', () => {
    const c = loadContent();
    expect(c.skills.nodes).toHaveLength(18);
    expect(c.skillById.size).toBe(c.skills.nodes.length);
    expect(c.skillById.get('L6')?.name).toBe('Phong Ấn Thủ');
  });

  it('lập index quái theo id, khớp số lượng mảng gốc', () => {
    const c = loadContent();
    expect(c.monsterById.size).toBe(c.monsters.monsters.length);
    expect(c.monsterById.get('cuong_thu')?.name).toBe('Cuồng Thử');
  });

  it('cache lại — gọi lần hai trả về đúng object cũ', () => {
    resetContentCache();
    const first = loadContent();
    expect(loadContent()).toBe(first);
  });

  it('reset cache rồi nạp lại ra nội dung tương đương', () => {
    const first = loadContent();
    resetContentCache();
    const second = loadContent();
    expect(second).not.toBe(first);
    expect(second.monsters.monsters).toEqual(first.monsters.monsters);
  });
});

describe('getMonster', () => {
  it('trả đúng quái theo id', () => {
    expect(getMonster(loadContent(), 'lang_am').maxHp).toBe(650);
  });

  it('id không có -> ContentError kèm tên id', () => {
    expect(() => getMonster(loadContent(), 'rong_lua')).toThrow(ContentError);
    expect(() => getMonster(loadContent(), 'rong_lua')).toThrow(/rong_lua/);
  });
});

describe('getScene', () => {
  it('trả đúng scene theo sceneId', () => {
    expect(getScene(loadContent(), 'act1_rung_tap_su').nodes.length).toBeGreaterThan(0);
  });

  it('sceneId không có -> ContentError', () => {
    expect(() => getScene(loadContent(), 'khong-co-scene')).toThrow(/khong-co-scene/);
  });

  it('mọi sceneId mà map 0 và map 1 cần đều tồn tại', () => {
    const c = loadContent();
    for (const id of [
      'act0_nhap_mon',
      'act0_tutorial_barks',
      'act1_rung_tap_su',
      'act1_mid_pillar_1',
      'act1_boss_lang_am',
      'act1_rescue',
    ]) {
      expect(() => getScene(c, id), id).not.toThrow();
    }
  });
});

describe('portraitTintOf', () => {
  it('đổi mã hex sang số nguyên cho Phaser', () => {
    // Tiểu Mễ: #8FD4A0 (data/characters.json) -> 0x8FD4A0 = 9426592
    expect(portraitTintOf(loadContent(), 'tieu_me')).toBe(0x8f_d4_a0);
  });

  it('nhân vật không có trong danh mục -> null, không văng lỗi', () => {
    expect(portraitTintOf(loadContent(), 'narrator')).toBeNull();
  });

  it('mọi nhân vật có tint đều cho số hợp lệ trong dải màu 24 bit', () => {
    const c = loadContent();
    for (const id of Object.keys(c.characters.characters)) {
      const tint = portraitTintOf(c, id);
      if (tint === null) continue;
      expect(Number.isInteger(tint), id).toBe(true);
      expect(tint, id).toBeGreaterThanOrEqual(0);
      expect(tint, id).toBeLessThanOrEqual(0xff_ff_ff);
    }
  });
});

/**
 * Lưới an toàn cho khớp nối MAP <-> NỘI DUNG. Map sinh ra từ `tools/make-maps.py`,
 * thoại nằm trong `data/dialogue/` — hai nguồn rời nhau nên rất dễ trôi lệch.
 * (Test này được thêm sau khi generator từng ghi nhầm TÊN FILE vào chỗ cần sceneId.)
 */
describe('map tham chiếu đúng nội dung', () => {
  const MAPS = ['map0_truong_hoc', 'map1_rung_tap_su'] as const;

  interface TiledObject {
    name: string;
    type: string;
    properties?: Array<{ name: string; value: unknown }>;
  }

  const objectsOf = (mapId: string): TiledObject[] => {
    const raw = JSON.parse(
      readFileSync(join(process.cwd(), 'public', 'assets', 'maps', `${mapId}.json`), 'utf-8'),
    ) as { layers: Array<{ type: string; objects?: TiledObject[] }> };
    return raw.layers.flatMap((l) => (l.type === 'objectgroup' ? (l.objects ?? []) : []));
  };

  const propOf = (o: TiledObject, key: string): unknown =>
    o.properties?.find((p) => p.name === key)?.value;

  it.each(MAPS)('%s: mọi sceneId đều có trong data/dialogue', (mapId) => {
    const c = loadContent();
    for (const o of objectsOf(mapId)) {
      const sceneId = propOf(o, 'sceneId');
      if (typeof sceneId !== 'string') continue;
      expect(() => getScene(c, sceneId), `${mapId}:${o.name} -> "${sceneId}"`).not.toThrow();
    }
  });

  it.each(MAPS)('%s: mọi monsterId đều có trong data/monsters.json', (mapId) => {
    const c = loadContent();
    for (const o of objectsOf(mapId)) {
      const monsterId = propOf(o, 'monsterId');
      if (typeof monsterId !== 'string') continue;
      expect(() => getMonster(c, monsterId), `${mapId}:${o.name}`).not.toThrow();
    }
  });

  it.each(MAPS)('%s: mọi characterId đều có trong data/characters.json', (mapId) => {
    const chars = loadContent().characters.characters;
    for (const o of objectsOf(mapId)) {
      const id = propOf(o, 'characterId');
      if (typeof id !== 'string') continue;
      expect(chars[id], `${mapId}:${o.name} -> "${id}"`).toBeDefined();
    }
  });

  it.each(MAPS)('%s: có đúng 1 điểm xuất phát của người chơi', (mapId) => {
    expect(objectsOf(mapId).filter((o) => o.type === 'spawn')).toHaveLength(1);
  });

  it('map1 có đủ 2 cột ấn, 1 boss, 1 lồng giam — các mốc bắt buộc của Màn 1', () => {
    const objs = objectsOf('map1_rung_tap_su');
    expect(objs.filter((o) => o.type === 'seal_pillar')).toHaveLength(2);
    expect(objs.filter((o) => o.type === 'cage')).toHaveLength(1);
    expect(objs.filter((o) => propOf(o, 'isBoss') === true)).toHaveLength(1);
  });

  it('map0 có lối ra dẫn tới map1', () => {
    const exits = objectsOf('map0_truong_hoc').filter((o) => o.type === 'exit');
    expect(exits).toHaveLength(1);
    expect(propOf(exits[0]!, 'targetMap')).toBe('map1_rung_tap_su');
  });
});
