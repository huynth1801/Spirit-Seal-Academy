import charactersRaw from '../../data/characters.json';
import monstersRaw from '../../data/monsters.json';
import skillsRaw from '../../data/skills.json';
import type { DialogueScene } from '../rules/dialogue';
import {
  CharactersFileSchema,
  DialogueSceneSchema,
  MonstersFileSchema,
  SkillsFileSchema,
  type CharactersFile,
  type Monster,
  type MonstersFile,
  type SkillNode,
  type SkillsFile,
} from './schema';

/**
 * Nạp và validate toàn bộ nội dung game.
 *
 * JSON được bundle thẳng (không fetch): không có request nào để hỏng, không có 404
 * giữa chừng màn chơi. Vẫn validate bằng Zod vì nội dung do người viết kịch bản sửa
 * tay — sai cấu trúc phải lộ ra lúc khởi động, không phải lúc quái spawn.
 */

/** Vite gom cả 18 scene lúc build. Khoá là đường dẫn tương đối tới file. */
const dialogueModules = import.meta.glob<unknown>('../../data/dialogue/*.json', {
  eager: true,
  import: 'default',
});

export interface GameContent {
  readonly characters: CharactersFile;
  readonly monsters: MonstersFile;
  readonly monsterById: ReadonlyMap<string, Monster>;
  readonly scenes: ReadonlyMap<string, DialogueScene>;
  readonly skills: SkillsFile;
  readonly skillById: ReadonlyMap<string, SkillNode>;
}

export class ContentError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'ContentError';
  }
}

function parseOrThrow<T>(
  schema: { safeParse(v: unknown): { success: true; data: T } | { success: false; error: { issues: ReadonlyArray<{ path: PropertyKey[]; message: string }> } } },
  raw: unknown,
  label: string,
): T {
  const r = schema.safeParse(raw);
  if (r.success) return r.data;
  const lines = r.error.issues
    .slice(0, 5)
    .map((i) => `  - ${i.path.map(String).join('.') || '(gốc)'}: ${i.message}`);
  throw new ContentError(`${label} sai cấu trúc:\n${lines.join('\n')}`);
}

let cached: GameContent | null = null;

export function loadContent(): GameContent {
  if (cached !== null) return cached;

  const characters = parseOrThrow(CharactersFileSchema, charactersRaw, 'data/characters.json');
  const monsters = parseOrThrow(MonstersFileSchema, monstersRaw, 'data/monsters.json');
  const skills = parseOrThrow(SkillsFileSchema, skillsRaw, 'data/skills.json');

  const monsterById = new Map<string, Monster>();
  for (const m of monsters.monsters) monsterById.set(m.id, m);

  const scenes = new Map<string, DialogueScene>();
  for (const [path, raw] of Object.entries(dialogueModules)) {
    const file = path.split('/').pop() ?? path;
    const scene = parseOrThrow(DialogueSceneSchema, raw, `data/dialogue/${file}`);
    if (scenes.has(scene.sceneId)) {
      throw new ContentError(`sceneId trùng "${scene.sceneId}" (${file})`);
    }
    scenes.set(scene.sceneId, scene);
  }

  const skillById = new Map<string, SkillNode>();
  for (const n of skills.nodes) skillById.set(n.id, n);

  cached = { characters, monsters, monsterById, scenes, skills, skillById };
  return cached;
}

/** Chỉ dùng trong test — xoá cache để nạp lại từ đầu. */
export function resetContentCache(): void {
  cached = null;
}

export function getMonster(content: GameContent, id: string): Monster {
  const m = content.monsterById.get(id);
  if (m === undefined) throw new ContentError(`Không có quái "${id}" trong data/monsters.json`);
  return m;
}

export function getScene(content: GameContent, sceneId: string): DialogueScene {
  const s = content.scenes.get(sceneId);
  if (s === undefined) throw new ContentError(`Không có scene thoại "${sceneId}"`);
  return s;
}

/** Màu viền chân dung của nhân vật, dùng cho hộp thoại. `null` nếu nhân vật không có. */
export function portraitTintOf(content: GameContent, speaker: string): number | null {
  const hex = content.characters.characters[speaker]?.portraitTint;
  return hex == null ? null : Number.parseInt(hex.slice(1), 16);
}
