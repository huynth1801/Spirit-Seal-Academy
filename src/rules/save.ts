import { z } from 'zod';
import { ELEMENTS, SKILL_BRANCHES } from './types';
import { MAP_IDS, type GameState } from './progression';

/**
 * Lưu/đọc ván chơi. Dữ liệu trong localStorage là dữ liệu NGOÀI: người chơi sửa được,
 * bản cũ ghi vào được, trình duyệt cắt cụt được. Luôn validate bằng schema lúc đọc.
 */

export const SAVE_VERSION = 1;
export const SAVE_KEY = 'ninja-school:save:v1';

const MapStateSchema = z.object({
  unlocked: z.boolean(),
  rescued: z.boolean(),
  clearedBoss: z.boolean(),
  eliteSpawned: z.boolean(),
});

const CompanionSchema = z.object({
  instanceId: z.string().min(1),
  monsterId: z.string().min(1),
  nickname: z.string().nullable(),
  element: z.enum(ELEMENTS),
  level: z.number().int().min(1).max(99),
  bond: z.number().int().min(0).max(200),
  bondFloor: z.number().int().min(0).max(200),
});

const GameStateSchema = z.object({
  runSeed: z.number().int(),
  // `.catch(0)`: bản lưu cũ chưa có trường này. Thiếu thì coi như lần vào đầu
  // tiên, KHÔNG coi là save hỏng.
  runAttempt: z.number().int().min(0).catch(0),
  playerLevel: z.number().int().min(1).max(99),
  playerExp: z.number().int().min(0),
  maps: z.object(Object.fromEntries(MAP_IDS.map((id) => [id, MapStateSchema])) as Record<
    (typeof MAP_IDS)[number],
    typeof MapStateSchema
  >),
  unlockedBranches: z.array(z.enum(SKILL_BRANCHES)),
  // `.catch([])` để bản lưu có TRƯỚC cây kỹ năng vẫn nạp được. Node bậc 1 sẽ
  // được `syncTier1Nodes` bù lại theo nhánh đã mở, nên không mất tiến độ.
  unlockedNodes: z.array(z.string().min(1)).catch([]),
  unlockedFeatures: z.array(z.string()),
  tamableElements: z.array(z.string()),
  party: z.array(CompanionSchema).max(2),
  stable: z.array(CompanionSchema),
  inventory: z.record(z.string(), z.number().int().min(0)),
  seen: z.array(z.string()),
  currentObjective: z.string().nullable(),
  // `.catch` thay vì `.default`: bản lưu v1 chưa có trường này. Thiếu thì coi như
  // sổ rỗng, KHÔNG coi là save hỏng — người chơi không đáng mất tiến độ vì một
  // trường mới. Mọi hạn ngạch reset về 0, đúng ý nghĩa "mỗi lượt chơi".
  bondLedger: z
    .record(z.string(), z.number().int())
    .catch({})
    .transform((v): Readonly<Record<string, number>> => v),
});

export const SaveFileSchema = z.object({
  version: z.literal(SAVE_VERSION),
  savedAt: z.string(),
  state: GameStateSchema,
});

export type SaveFile = z.infer<typeof SaveFileSchema>;

/*
 * Chốt tại compile time: `deserialize` trả `result.data.state` vào chỗ khai kiểu
 * `GameState`, nên thứ schema đọc ra PHẢI khớp hình `GameState`. Thêm field vào
 * `GameState` mà quên khai trong schema -> đỏ ngay ở `deserialize`, chứ không
 * phải lúc người chơi mất tiến độ. Không cần hằng kiểm tra riêng.
 */

/** Chỉ cần đúng 2 hàm này — nhận interface để test không cần DOM. */
export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type LoadResult =
  | { readonly status: 'ok'; readonly state: GameState }
  | { readonly status: 'empty' }
  | { readonly status: 'corrupt'; readonly detail: string };

export function serialize(state: GameState, savedAt: string): string {
  // Không dùng `satisfies SaveFile`: GameState là readonly sâu, còn z.infer ra mảng
  // mutable — chiều readonly -> mutable không gán được. Chiều cần đúng (parse -> state)
  // đã được SCHEMA_COVERS_STATE chốt ở trên.
  return JSON.stringify({ version: SAVE_VERSION, savedAt, state });
}

export function deserialize(raw: string): LoadResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { status: 'corrupt', detail: `JSON hỏng: ${msg}` };
  }

  const result = SaveFileSchema.safeParse(parsed);
  if (!result.success) {
    const first = result.error.issues[0];
    const where = first === undefined ? '?' : first.path.join('.');
    const why = first === undefined ? 'không rõ' : first.message;
    return { status: 'corrupt', detail: `Sai cấu trúc tại "${where}": ${why}` };
  }
  return { status: 'ok', state: result.data.state };
}

/** Ghi save. Hỏng storage (hết quota, chế độ riêng tư) KHÔNG được làm sập game. */
export function saveGame(storage: SaveStorage, state: GameState, savedAt: string): boolean {
  try {
    storage.setItem(SAVE_KEY, serialize(state, savedAt));
    return true;
  } catch {
    return false;
  }
}

export function loadGame(storage: SaveStorage): LoadResult {
  let raw: string | null;
  try {
    raw = storage.getItem(SAVE_KEY);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { status: 'corrupt', detail: `Không đọc được storage: ${msg}` };
  }
  if (raw === null || raw === '') return { status: 'empty' };
  return deserialize(raw);
}

export function clearSave(storage: SaveStorage): boolean {
  try {
    storage.removeItem(SAVE_KEY);
    return true;
  } catch {
    return false;
  }
}
