import { z } from 'zod';

/**
 * Đọc tầng object của Tiled thành mô tả có kiểu.
 *
 * Hàm thuần, không đụng Phaser: map do `tools/make-maps.py` sinh ra, nên sai sót
 * ở đó phải lộ ra trong test chứ không phải lúc chạy game và thấy boss không spawn.
 */

const PropertySchema = z.object({
  name: z.string(),
  value: z.union([z.string(), z.number(), z.boolean()]),
});

const RawObjectSchema = z.object({
  name: z.string(),
  type: z.string(),
  x: z.number(),
  y: z.number(),
  properties: z.array(PropertySchema).optional(),
});

const ObjectLayerSchema = z.object({
  type: z.literal('objectgroup'),
  objects: z.array(RawObjectSchema),
});

const TiledMapSchema = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  tilewidth: z.number().int().positive(),
  tileheight: z.number().int().positive(),
  layers: z.array(z.union([ObjectLayerSchema, z.looseObject({ type: z.string() })])),
});

export const OBJECT_KINDS = [
  'spawn',
  'enemy',
  'seal_pillar',
  'cage',
  'chest',
  'exit',
  'npc',
  'tutorial',
  'cutscene',
  'arena',
] as const;
export type ObjectKind = (typeof OBJECT_KINDS)[number];

export interface LevelObject {
  readonly name: string;
  readonly kind: ObjectKind;
  readonly x: number;
  readonly y: number;
  readonly props: Readonly<Record<string, string | number | boolean>>;
}

export class LevelDataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LevelDataError';
  }
}

const isObjectKind = (v: string): v is ObjectKind => (OBJECT_KINDS as readonly string[]).includes(v);

export interface LevelObjects {
  readonly all: readonly LevelObject[];
  readonly spawn: LevelObject;
  byKind(kind: ObjectKind): readonly LevelObject[];
}

export function parseLevelObjects(rawMap: unknown, mapId: string): LevelObjects {
  const parsed = TiledMapSchema.safeParse(rawMap);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new LevelDataError(
      `Map "${mapId}" sai cấu trúc tại "${first?.path.map(String).join('.') ?? '?'}": ${first?.message ?? '?'}`,
    );
  }

  const all: LevelObject[] = [];
  for (const layer of parsed.data.layers) {
    if (layer.type !== 'objectgroup') continue;
    const group = ObjectLayerSchema.parse(layer);
    for (const o of group.objects) {
      if (!isObjectKind(o.type)) {
        throw new LevelDataError(`Map "${mapId}": object "${o.name}" có loại lạ "${o.type}"`);
      }
      const props: Record<string, string | number | boolean> = {};
      for (const p of o.properties ?? []) props[p.name] = p.value;
      all.push({ name: o.name, kind: o.type, x: o.x, y: o.y, props });
    }
  }

  const spawns = all.filter((o) => o.kind === 'spawn');
  const spawn = spawns[0];
  if (spawn === undefined || spawns.length > 1) {
    throw new LevelDataError(`Map "${mapId}": cần đúng 1 điểm xuất phát, đang có ${String(spawns.length)}`);
  }

  const index = new Map<ObjectKind, LevelObject[]>();
  for (const o of all) {
    const list = index.get(o.kind);
    if (list === undefined) index.set(o.kind, [o]);
    else list.push(o);
  }

  return { all, spawn, byKind: (kind) => index.get(kind) ?? [] };
}

/** Lấy thuộc tính bắt buộc, kiểu chuỗi. Thiếu thì báo rõ object nào. */
export function requireString(o: LevelObject, key: string): string {
  const v = o.props[key];
  if (typeof v !== 'string' || v === '') {
    throw new LevelDataError(`Object "${o.name}" thiếu thuộc tính chuỗi "${key}"`);
  }
  return v;
}

export function optionalString(o: LevelObject, key: string): string | null {
  const v = o.props[key];
  return typeof v === 'string' && v !== '' ? v : null;
}

export function numberProp(o: LevelObject, key: string, fallback: number): number {
  const v = o.props[key];
  return typeof v === 'number' ? v : fallback;
}

export function boolProp(o: LevelObject, key: string): boolean {
  return o.props[key] === true;
}
