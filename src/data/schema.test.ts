import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CharactersFileSchema,
  DialogueSceneSchema,
  MonstersFileSchema,
  MonsterSchema,
} from './schema';

const DATA = join(process.cwd(), 'data');
const readJson = (...p: string[]): unknown => JSON.parse(readFileSync(join(DATA, ...p), 'utf-8'));

/** Validate dữ liệu THẬT. Sửa nội dung mà sai cấu trúc thì test đỏ ngay. */
describe('data/characters.json', () => {
  const raw = readJson('characters.json');

  it('khớp schema', () => {
    const r = CharactersFileSchema.safeParse(raw);
    expect(r.error?.issues ?? []).toEqual([]);
    expect(r.success).toBe(true);
  });

  it('có đủ 7 nhân vật và 5 hệ', () => {
    const f = CharactersFileSchema.parse(raw);
    expect(Object.keys(f.characters)).toHaveLength(7);
    expect(Object.keys(f.elements)).toHaveLength(5);
  });

  it('mọi nhân vật trỏ tới hệ có khai báo', () => {
    const f = CharactersFileSchema.parse(raw);
    for (const [id, c] of Object.entries(f.characters)) {
      expect(f.elements[c.element], `${id} -> hệ "${c.element}"`).toBeDefined();
    }
  });

  it('người chơi và Tiểu Mễ đều tồn tại — hai nhân vật xuất hiện ở mọi màn', () => {
    const f = CharactersFileSchema.parse(raw);
    expect(f.characters['player']).toBeDefined();
    expect(f.characters['tieu_me']?.displayName).toBe('Tiểu Mễ');
  });
});

describe('data/monsters.json', () => {
  const raw = readJson('monsters.json');

  it('khớp schema', () => {
    const r = MonstersFileSchema.safeParse(raw);
    expect(r.error?.issues ?? []).toEqual([]);
    expect(r.success).toBe(true);
  });

  it('tỉ lệ bắt nền trong file KHỚP hằng số trong code — hai nguồn không được lệch', async () => {
    const f = MonstersFileSchema.parse(raw);
    const { BASE_BP, GEM_BP } = await import('../rules/capture');
    for (const [id, info] of Object.entries(f.rarity)) {
      expect(info.baseCaptureBp, `rarity.${id}`).toBe(BASE_BP[id as keyof typeof BASE_BP]);
    }
    for (const [id, info] of Object.entries(f.gems)) {
      expect(info.multBp, `gems.${id}`).toBe(GEM_BP[id as keyof typeof GEM_BP]);
    }
  });

  it('id quái không trùng nhau', () => {
    const f = MonstersFileSchema.parse(raw);
    const ids = f.monsters.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('mọi vật phẩm rơi ra đều có khai báo (trong materials hoặc gems)', () => {
    const f = MonstersFileSchema.parse(raw);
    const known = new Set([...Object.keys(f.materials), ...Object.keys(f.gems)]);
    for (const m of f.monsters) {
      for (const d of m.drops) {
        expect(known.has(d), `${m.id} rơi "${d}" nhưng chưa khai báo`).toBe(true);
      }
    }
  });

  it('mọi nguyên liệu tiến hoá đều có khai báo', () => {
    const f = MonstersFileSchema.parse(raw);
    const known = new Set(Object.keys(f.materials));
    for (const m of f.monsters) {
      const stages = [
        m.evolution?.tier2,
        m.evolution?.tier3?.cuong,
        m.evolution?.tier3?.linh,
      ].filter((s) => s !== undefined);
      for (const s of stages) {
        for (const mat of Object.keys(s.mats)) {
          expect(known.has(mat), `${m.id} cần "${mat}" nhưng chưa khai báo`).toBe(true);
        }
      }
    }
  });

  it('tiến hoá tier3 đòi cấp và Bond không thấp hơn tier2', () => {
    const f = MonstersFileSchema.parse(raw);
    for (const m of f.monsters) {
      const t2 = m.evolution?.tier2;
      const t3 = m.evolution?.tier3;
      if (t2 === undefined || t3 === undefined) continue;
      for (const [branch, s] of Object.entries(t3)) {
        expect(s.reqLevel, `${m.id}.${branch}.reqLevel`).toBeGreaterThanOrEqual(t2.reqLevel);
        expect(s.reqBond, `${m.id}.${branch}.reqBond`).toBeGreaterThanOrEqual(t2.reqBond);
      }
    }
  });

  it('cuong_thu — quái đầu tiên người chơi bắt — có đúng chỉ số bảng docs/05', () => {
    const f = MonstersFileSchema.parse(raw);
    const ct = f.monsters.find((m) => m.id === 'cuong_thu');
    expect(ct).toBeDefined();
    expect(ct).toMatchObject({ maxHp: 70, atk: 14, def: 4, spd: 140, map: 'map1_rung_tap_su' });
  });

  it('lang_am — mini-boss Màn 1 — có đúng chỉ số bảng docs/05', () => {
    const f = MonstersFileSchema.parse(raw);
    expect(f.monsters.find((m) => m.id === 'lang_am')).toMatchObject({
      maxHp: 650,
      atk: 22,
      def: 14,
      spd: 120,
    });
  });
});

describe('MonsterSchema — từ chối dữ liệu sai', () => {
  const valid = {
    id: 'x',
    name: 'X',
    map: 'map1_rung_tap_su',
    element: 'hoa',
    rarity: 'thuong',
    role: 'Tank',
    maxHp: 10,
    atk: 1,
    def: 1,
    spd: 1,
    behavior: 'đi',
    drops: [],
  };

  it('bản hợp lệ tối thiểu được chấp nhận', () => {
    expect(MonsterSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ['map lạ', { map: 'map9' }],
    ['hệ lạ', { element: 'bang' }],
    ['độ hiếm lạ', { rarity: 'than_thoai' }],
    ['maxHp = 0', { maxHp: 0 }],
    ['maxHp âm', { maxHp: -5 }],
    ['maxHp không nguyên', { maxHp: 10.5 }],
    ['atk âm', { atk: -1 }],
    ['id rỗng', { id: '' }],
    ['tên rỗng', { name: '' }],
    ['drops chứa chuỗi rỗng', { drops: [''] }],
  ])('từ chối %s', (_label, patch) => {
    expect(MonsterSchema.safeParse({ ...valid, ...patch }).success).toBe(false);
  });

  it('reqBond vượt trần 200 bị từ chối', () => {
    const r = MonsterSchema.safeParse({
      ...valid,
      evolution: { tier2: { name: 'Y', reqLevel: 5, reqBond: 999, mats: { a: 1 } } },
    });
    expect(r.success).toBe(false);
  });
});

describe('data/dialogue/*.json', () => {
  const dir = join(DATA, 'dialogue');
  const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();

  it.each(files)('%s khớp schema', (file) => {
    const r = DialogueSceneSchema.safeParse(readJson('dialogue', file));
    expect(r.error?.issues ?? []).toEqual([]);
    expect(r.success).toBe(true);
  });

  it('sceneId không trùng nhau giữa các file', () => {
    const ids = files.map((f) => DialogueSceneSchema.parse(readJson('dialogue', f)).sceneId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('mọi lời thoại nằm trong giới hạn độ dài của docs/04 (R2: tối đa ~18 từ)', () => {
    const tooLong: string[] = [];
    for (const file of files) {
      for (const n of DialogueSceneSchema.parse(readJson('dialogue', file)).nodes) {
        if (n.line.trim().split(/\s+/).length > 18) tooLong.push(`${file}:${n.dialogueId}`);
      }
    }
    expect(tooLong).toEqual([]);
  });

  it('mọi speaker đều là nhân vật có khai báo (hoặc "narrator"/"system")', () => {
    const chars = CharactersFileSchema.parse(readJson('characters.json')).characters;
    const allowed = new Set([...Object.keys(chars), 'narrator', 'system']);
    const unknown = new Set<string>();
    for (const file of files) {
      for (const n of DialogueSceneSchema.parse(readJson('dialogue', file)).nodes) {
        if (!allowed.has(n.speaker)) unknown.add(`${file}:${n.speaker}`);
      }
    }
    expect([...unknown]).toEqual([]);
  });
});

describe('DialogueSceneSchema — từ chối dữ liệu sai', () => {
  const base = {
    sceneId: 's',
    map: 'map0_truong_hoc',
    skippable: true,
    nodes: [{ dialogueId: 'a', speaker: 'player', line: 'xin chào', nextId: null }],
  };

  it('bản hợp lệ tối thiểu được chấp nhận', () => {
    expect(DialogueSceneSchema.safeParse(base).success).toBe(true);
  });

  it('scene không có node nào bị từ chối', () => {
    expect(DialogueSceneSchema.safeParse({ ...base, nodes: [] }).success).toBe(false);
  });

  it('thiếu skippable bị từ chối — nút Skip là bắt buộc theo docs/04', () => {
    const { skippable: _omit, ...withoutSkippable } = base;
    expect(DialogueSceneSchema.safeParse(withoutSkippable).success).toBe(false);
  });

  it('chỉ 1 lựa chọn bị từ chối (tối thiểu 2)', () => {
    const nodes = [{ ...base.nodes[0]!, choices: [{ label: 'a', nextId: 'b' }] }];
    expect(DialogueSceneSchema.safeParse({ ...base, nodes }).success).toBe(false);
  });

  it('4 lựa chọn bị từ chối (tối đa 3)', () => {
    const choices = ['a', 'b', 'c', 'd'].map((l) => ({ label: l, nextId: 'b' }));
    expect(DialogueSceneSchema.safeParse({ ...base, nodes: [{ ...base.nodes[0]!, choices }] }).success).toBe(false);
  });

  it('portraitTint sai định dạng hex bị từ chối', () => {
    const nodes = [{ ...base.nodes[0]!, portraitTint: 'đỏ' }];
    expect(DialogueSceneSchema.safeParse({ ...base, nodes }).success).toBe(false);
  });

  it('trigger ngoài danh sách bị từ chối', () => {
    expect(DialogueSceneSchema.safeParse({ ...base, trigger: 'onWhatever' }).success).toBe(false);
  });

  it('lời thoại rỗng bị từ chối', () => {
    expect(DialogueSceneSchema.safeParse({ ...base, nodes: [{ ...base.nodes[0]!, line: '' }] }).success).toBe(false);
  });
});
