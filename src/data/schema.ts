import { z } from 'zod';
import { ELEMENTS, GEMS, RARITIES } from '../rules/types';
import { MAP_IDS } from '../rules/progression';

/**
 * Schema cho `data/*.json`. Dữ liệu nội dung do người viết kịch bản sửa tay,
 * nên phải chặn ở biên lúc nạp — sai một chữ `elemnt` thì báo ngay, chứ không
 * để tới lúc quái spawn ra mới `undefined`.
 */

const HEX_TINT = /^#[0-9A-Fa-f]{6}$/;

export const ElementInfoSchema = z.object({
  name: z.string().min(1),
  tint: z.string().regex(HEX_TINT, 'tint phải dạng #RRGGBB'),
  theme: z.string().min(1),
});

export const CharacterSchema = z.object({
  displayName: z.string().min(1),
  role: z.string().min(1),
  element: z.enum(ELEMENTS),
  portraitTint: z.string().regex(HEX_TINT).nullable(),
  voice: z.string().min(1),
  bio: z.string().min(1),
});

export const CharactersFileSchema = z.object({
  elements: z.record(z.enum(ELEMENTS), ElementInfoSchema),
  characters: z.record(z.string().min(1), CharacterSchema),
});

const MatsSchema = z.record(z.string().min(1), z.number().int().min(1));

const EvolutionStageSchema = z.object({
  name: z.string().min(1),
  reqLevel: z.number().int().min(1),
  reqBond: z.number().int().min(0).max(200),
  mats: MatsSchema,
  gain: z.string().min(1).optional(),
});

export const MonsterSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  map: z.enum(MAP_IDS),
  element: z.enum(ELEMENTS),
  rarity: z.enum(RARITIES),
  role: z.string().min(1),
  maxHp: z.number().int().min(1),
  atk: z.number().int().min(0),
  def: z.number().int().min(0),
  spd: z.number().int().min(0),
  behavior: z.string().min(1),
  drops: z.array(z.string().min(1)),
  evolution: z
    .object({
      tier2: EvolutionStageSchema.optional(),
      tier3: z
        .object({ cuong: EvolutionStageSchema, linh: EvolutionStageSchema })
        .optional(),
    })
    .nullable()
    .optional(),
});

export const MonstersFileSchema = z.object({
  rarity: z.record(z.enum(RARITIES), z.object({ name: z.string().min(1), baseCaptureBp: z.number().int().min(1) })),
  gems: z.record(
    z.enum(GEMS),
    z.object({ name: z.string().min(1), multBp: z.number().int().min(1), note: z.string().min(1) }),
  ),
  monsters: z.array(MonsterSchema).min(1),
  materials: z.record(z.string().min(1), z.object({ name: z.string().min(1), from: z.string().min(1) })),
});

export const DialogueChoiceSchema = z.object({
  label: z.string().min(1),
  nextId: z.string().min(1),
  triggerEvent: z.string().min(1).nullable().optional(),
});

export const DialogueNodeSchema = z.object({
  dialogueId: z.string().min(1),
  speaker: z.string().min(1),
  portraitTint: z.string().regex(HEX_TINT).nullable().optional(),
  line: z.string().min(1),
  nextId: z.string().min(1).nullable(),
  triggerEvent: z.string().min(1).nullable().optional(),
  choices: z.array(DialogueChoiceSchema).min(2).max(3).optional(),
  sfx: z.string().min(1).nullable().optional(),
  note: z.string().nullable().optional(),
});

export const DialogueSceneSchema = z.object({
  sceneId: z.string().min(1),
  map: z.string().min(1),
  act: z.number().int().min(0).max(4).optional(),
  trigger: z.enum(['onEnter', 'onObjective', 'onDefeat', 'onInteract', 'onSystem']).optional(),
  skippable: z.boolean(),
  estimatedSeconds: z.number().int().min(1).optional(),
  nodes: z.array(DialogueNodeSchema).min(1),
});

export type CharactersFile = z.infer<typeof CharactersFileSchema>;
export type MonstersFile = z.infer<typeof MonstersFileSchema>;
export type Monster = z.infer<typeof MonsterSchema>;
export type ParsedDialogueScene = z.infer<typeof DialogueSceneSchema>;
