import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import {
  CharactersFileSchema,
  DialogueSceneSchema,
  MonstersFileSchema,
  MonsterSchema,
  SkillsFileSchema,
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


/** Dữ liệu THẬT của cây kỹ năng + các ca schema phải TỪ CHỐI. */
describe('data/skills.json', () => {
  const raw = readJson('skills.json');
  const ok = (): z.infer<typeof SkillsFileSchema> => SkillsFileSchema.parse(raw);
  /** Chép sâu rồi sửa một chỗ — để mỗi ca hỏng chỉ sai đúng thứ đang kiểm. */
  const méo = (sửa: (f: { shardItem: Record<string, string>; nodes: Record<string, unknown>[] }) => void): unknown => {
    const c = structuredClone(raw) as { shardItem: Record<string, string>; nodes: Record<string, unknown>[] };
    sửa(c);
    return c;
  };

  it('khớp schema', () => {
    const r = SkillsFileSchema.safeParse(raw);
    expect(r.error?.issues ?? []).toEqual([]);
    expect(r.success).toBe(true);
  });

  it('đủ 18 node: 3 nhánh × 6', () => {
    const f = ok();
    expect(f.nodes).toHaveLength(18);
    for (const b of ['fire', 'wind', 'thunder'] as const) {
      expect(f.nodes.filter((n) => n.branch === b), b).toHaveLength(6);
    }
  });

  it('mỗi nhánh 3 node bậc 1 + 3 node bậc 2 (docs/02 §3)', () => {
    const f = ok();
    for (const b of ['fire', 'wind', 'thunder'] as const) {
      const n = f.nodes.filter((x) => x.branch === b);
      expect(n.filter((x) => x.tier === 1), `${b} bậc 1`).toHaveLength(3);
      expect(n.filter((x) => x.tier === 2), `${b} bậc 2`).toHaveLength(3);
    }
  });

  it('ba node ★ đúng là ba kỹ năng tiền bối dạy: H1 / P1 / L1', () => {
    const f = ok();
    expect(f.nodes.filter((n) => n.starter).map((n) => n.id).sort()).toEqual(['H1', 'L1', 'P1']);
  });

  it('Mảnh hệ trỏ đúng mã vật phẩm dùng trong monsters.json', () => {
    expect(ok().shardItem).toEqual({ fire: 'manh_hoa', wind: 'manh_phong', thunder: 'manh_loi' });
  });

  it('L6 Phong Ấn Thủ tồn tại — node then chốt của build bắt quái', () => {
    const l6 = ok().nodes.find((n) => n.id === 'L6');
    expect(l6?.name).toBe('Phong Ấn Thủ');
    expect(l6?.tier).toBe(2);
  });

  it('TỪ CHỐI: node bậc 1 mà đòi Mảnh', () => {
    const r = SkillsFileSchema.safeParse(méo((f) => { f.nodes[0]!['shardCost'] = 2; }));
    expect(r.success).toBe(false);
    expect(JSON.stringify(r.error?.issues)).toContain('bậc 1 phải có shardCost = 0');
  });

  it('TỪ CHỐI: node bậc 2 mà miễn phí', () => {
    const r = SkillsFileSchema.safeParse(méo((f) => {
      const i = f.nodes.findIndex((n) => n['tier'] === 2);
      f.nodes[i]!['shardCost'] = 0;
    }));
    expect(r.success).toBe(false);
    expect(JSON.stringify(r.error?.issues)).toContain('bậc 2 phải tốn Mảnh');
  });

  it('TỪ CHỐI: điều kiện tiên quyết trỏ vào node không tồn tại', () => {
    const r = SkillsFileSchema.safeParse(méo((f) => { f.nodes[2]!['requires'] = ['KHONG_CO']; }));
    expect(r.success).toBe(false);
    expect(JSON.stringify(r.error?.issues)).toContain('không tồn tại');
  });

  it('TỪ CHỐI: tiên quyết trỏ sang nhánh khác', () => {
    const r = SkillsFileSchema.safeParse(méo((f) => {
      const i = f.nodes.findIndex((n) => n['id'] === 'P4');
      f.nodes[i]!['requires'] = ['H1'];
    }));
    expect(r.success).toBe(false);
    expect(JSON.stringify(r.error?.issues)).toContain('nhánh khác');
  });

  it('TỪ CHỐI: node bậc 1 phụ thuộc node bậc 2 — sẽ không bao giờ mở được', () => {
    const r = SkillsFileSchema.safeParse(méo((f) => {
      const i = f.nodes.findIndex((n) => n['id'] === 'H2');
      f.nodes[i]!['requires'] = ['H4'];
    }));
    expect(r.success).toBe(false);
    expect(JSON.stringify(r.error?.issues)).toContain('bậc cao hơn');
  });

  it('TỪ CHỐI: id node trùng', () => {
    const r = SkillsFileSchema.safeParse(méo((f) => { f.nodes[1]!['id'] = f.nodes[0]!['id']; }));
    expect(r.success).toBe(false);
    expect(JSON.stringify(r.error?.issues)).toContain('trùng');
  });

  it('TỪ CHỐI: id sai khuôn (không phải H/P/L + 1..6)', () => {
    const r = SkillsFileSchema.safeParse(méo((f) => { f.nodes[0]!['id'] = 'X9'; }));
    expect(r.success).toBe(false);
  });

  it('TỪ CHỐI: nhánh có hai node ★ — UI sẽ không biết dạy cái nào', () => {
    const r = SkillsFileSchema.safeParse(méo((f) => {
      const i = f.nodes.findIndex((n) => n['branch'] === 'fire' && n['starter'] === false);
      f.nodes[i]!['starter'] = true;
    }));
    expect(r.success).toBe(false);
    expect(JSON.stringify(r.error?.issues)).toContain('đúng 1 node ★');
  });

  it('TỪ CHỐI: nhánh không có node ★ nào', () => {
    const r = SkillsFileSchema.safeParse(méo((f) => {
      for (const n of f.nodes) if (n['branch'] === 'wind') n['starter'] = false;
    }));
    expect(r.success).toBe(false);
  });

  it('TỪ CHỐI: thiếu Mảnh của một nhánh — z.record khoá enum bắt buộc đủ ba', () => {
    const r = SkillsFileSchema.safeParse(méo((f) => { delete f.shardItem['thunder']; }));
    expect(r.success).toBe(false);
  });

  it('TỪ CHỐI: nodes rỗng', () => {
    expect(SkillsFileSchema.safeParse({ shardItem: ok().shardItem, nodes: [] }).success).toBe(false);
  });
});
