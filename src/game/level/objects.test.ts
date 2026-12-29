import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  boolProp,
  LevelDataError,
  numberProp,
  optionalString,
  parseLevelObjects,
  requireString,
  type LevelObject,
} from './objects';

const readMap = (id: string): unknown =>
  JSON.parse(readFileSync(join(process.cwd(), 'public', 'assets', 'maps', `${id}.json`), 'utf-8'));

describe('parseLevelObjects — map thật', () => {
  it('map1 đọc ra đủ object và đúng điểm xuất phát', () => {
    const o = parseLevelObjects(readMap('map1_rung_tap_su'), 'map1');
    expect(o.all.length).toBeGreaterThan(10);
    expect(o.spawn.name).toBe('player_spawn');
  });

  it('map1 có đúng 2 cột ấn, 1 lồng, 1 rương, 1 đấu trường', () => {
    const o = parseLevelObjects(readMap('map1_rung_tap_su'), 'map1');
    expect(o.byKind('seal_pillar')).toHaveLength(2);
    expect(o.byKind('cage')).toHaveLength(1);
    expect(o.byKind('chest')).toHaveLength(1);
    expect(o.byKind('arena')).toHaveLength(1);
  });

  it('cột ấn thứ nhất nằm TRƯỚC cột thứ hai theo trục ngang — thứ tự nhịp màn', () => {
    const pillars = parseLevelObjects(readMap('map1_rung_tap_su'), 'map1').byKind('seal_pillar');
    const byIndex = [...pillars].sort((a, b) => numberProp(a, 'index', 0) - numberProp(b, 'index', 0));
    expect(byIndex[0]!.x).toBeLessThan(byIndex[1]!.x);
  });

  it('boss nằm SAU cột ấn thứ hai, lồng giam nằm SAU boss — nhịp docs/03', () => {
    const o = parseLevelObjects(readMap('map1_rung_tap_su'), 'map1');
    const pillar2 = o.byKind('seal_pillar').find((p) => numberProp(p, 'index', 0) === 2);
    const boss = o.byKind('enemy').find((e) => boolProp(e, 'isBoss'));
    const cage = o.byKind('cage')[0];
    expect(pillar2).toBeDefined();
    expect(boss!.x).toBeGreaterThan(pillar2!.x);
    expect(cage!.x).toBeGreaterThan(boss!.x);
  });

  it('map0 có lối ra và 2 NPC', () => {
    const o = parseLevelObjects(readMap('map0_truong_hoc'), 'map0');
    expect(o.byKind('exit')).toHaveLength(1);
    expect(o.byKind('npc')).toHaveLength(2);
  });

  it('byKind cho loại không có trả mảng rỗng, không phải undefined', () => {
    expect(parseLevelObjects(readMap('map0_truong_hoc'), 'map0').byKind('seal_pillar')).toEqual([]);
  });
});

describe('parseLevelObjects — dữ liệu hỏng', () => {
  const base = {
    width: 10,
    height: 10,
    tilewidth: 16,
    tileheight: 16,
    layers: [
      {
        type: 'objectgroup',
        objects: [{ name: 'player_spawn', type: 'spawn', x: 0, y: 0 }],
      },
    ],
  };

  it('bản tối thiểu hợp lệ đọc được', () => {
    expect(parseLevelObjects(base, 'm').spawn.name).toBe('player_spawn');
  });

  it('không có điểm xuất phát -> báo lỗi chỉ rõ map', () => {
    const noSpawn = { ...base, layers: [{ type: 'objectgroup', objects: [] }] };
    expect(() => parseLevelObjects(noSpawn, 'm')).toThrow(LevelDataError);
    expect(() => parseLevelObjects(noSpawn, 'm')).toThrow(/cần đúng 1 điểm xuất phát, đang có 0/);
  });

  it('hai điểm xuất phát -> báo lỗi (không âm thầm lấy cái đầu)', () => {
    const two = {
      ...base,
      layers: [
        {
          type: 'objectgroup',
          objects: [
            { name: 'a', type: 'spawn', x: 0, y: 0 },
            { name: 'b', type: 'spawn', x: 9, y: 0 },
          ],
        },
      ],
    };
    expect(() => parseLevelObjects(two, 'm')).toThrow(/đang có 2/);
  });

  it('loại object lạ -> báo lỗi kèm tên object', () => {
    const weird = {
      ...base,
      layers: [
        {
          type: 'objectgroup',
          objects: [
            { name: 'player_spawn', type: 'spawn', x: 0, y: 0 },
            { name: 'con_rong', type: 'dragon', x: 1, y: 1 },
          ],
        },
      ],
    };
    expect(() => parseLevelObjects(weird, 'm')).toThrow(/object "con_rong" có loại lạ "dragon"/);
  });

  it.each([
    ['thiếu width', { height: 10, tilewidth: 16, tileheight: 16, layers: [] }],
    ['tilewidth = 0', { ...base, tilewidth: 0 }],
    ['layers không phải mảng', { ...base, layers: 'x' }],
    ['null', null],
    ['chuỗi', 'không phải map'],
  ])('%s -> LevelDataError', (_label, raw) => {
    expect(() => parseLevelObjects(raw, 'm')).toThrow(LevelDataError);
  });

  it('map không có tầng object nào -> báo thiếu điểm xuất phát', () => {
    expect(() => parseLevelObjects({ ...base, layers: [{ type: 'tilelayer' }] }, 'm')).toThrow(
      /cần đúng 1 điểm xuất phát/,
    );
  });
});

describe('đọc thuộc tính', () => {
  const obj: LevelObject = {
    name: 'test',
    kind: 'enemy',
    x: 0,
    y: 0,
    props: { monsterId: 'cuong_thu', hits: 3, isBoss: true, empty: '' },
  };

  it('requireString trả đúng giá trị', () => {
    expect(requireString(obj, 'monsterId')).toBe('cuong_thu');
  });

  it.each(['khong_co', 'empty', 'hits'])('requireString ném lỗi với "%s"', (key) => {
    expect(() => requireString(obj, key)).toThrow(/thiếu thuộc tính chuỗi/);
  });

  it('optionalString trả null thay vì ném lỗi', () => {
    expect(optionalString(obj, 'khong_co')).toBeNull();
    expect(optionalString(obj, 'empty')).toBeNull();
    expect(optionalString(obj, 'monsterId')).toBe('cuong_thu');
  });

  it('numberProp dùng giá trị mặc định khi thiếu hoặc sai kiểu', () => {
    expect(numberProp(obj, 'hits', 99)).toBe(3);
    expect(numberProp(obj, 'khong_co', 99)).toBe(99);
    expect(numberProp(obj, 'monsterId', 99)).toBe(99);
  });

  it('boolProp chỉ đúng với true thật, không nhận chuỗi "true"', () => {
    expect(boolProp(obj, 'isBoss')).toBe(true);
    expect(boolProp(obj, 'khong_co')).toBe(false);
    expect(boolProp({ ...obj, props: { isBoss: 'true' } }, 'isBoss')).toBe(false);
  });
});
