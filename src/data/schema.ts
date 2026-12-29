import { z } from 'zod';
import { ELEMENTS, GEMS, RARITIES, SKILL_BRANCHES } from '../rules/types';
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

export const SkillNodeSchema = z.object({
  /** Mã ngắn (`H1`, `L6`) — ĐÂY là giao kèo giữa dữ liệu và mã game. */
  id: z.string().regex(/^[HPL][1-6]$/, 'id phải dạng H1..H6 / P1..P6 / L1..L6'),
  branch: z.enum(SKILL_BRANCHES),
  tier: z.union([z.literal(1), z.literal(2)]),
  /** Node ★ của nhánh — kỹ năng tiền bối dạy ngay trong màn của họ. */
  starter: z.boolean(),
  name: z.string().min(1),
  effect: z.string().min(1),
  /** Bậc 1 = 0 (mở theo nhánh). Bậc 2 > 0 (mua bằng Mảnh hệ). */
  shardCost: z.number().int().min(0),
  requires: z.array(z.string()),
});

export const SkillsFileSchema = z
  .object({
    shardItem: z.record(z.enum(SKILL_BRANCHES), z.string().min(1)),
    nodes: z.array(SkillNodeSchema).min(1),
  })
  .superRefine((f, ctx) => {
    const byId = new Map(f.nodes.map((n) => [n.id, n]));
    if (byId.size !== f.nodes.length) {
      ctx.addIssue({ code: 'custom', message: 'id node bị trùng' });
    }
    for (const n of f.nodes) {
      // Bậc 1 phải miễn phí, bậc 2 phải tốn Mảnh — nếu không thì cái "bậc" chỉ
      // là nhãn trang trí, không ràng buộc gì tiến độ.
      if (n.tier === 1 && n.shardCost !== 0) {
        ctx.addIssue({ code: 'custom', message: `${n.id}: node bậc 1 phải có shardCost = 0` });
      }
      if (n.tier === 2 && n.shardCost <= 0) {
        ctx.addIssue({ code: 'custom', message: `${n.id}: node bậc 2 phải tốn Mảnh` });
      }
      for (const r of n.requires) {
        const dep = byId.get(r);
        if (dep === undefined) {
          ctx.addIssue({ code: 'custom', message: `${n.id} cần "${r}" không tồn tại` });
          continue;
        }
        if (dep.branch !== n.branch) {
          ctx.addIssue({ code: 'custom', message: `${n.id} cần "${r}" ở nhánh khác` });
        }
        // Chặn vòng lặp và thứ tự ngược: một node chỉ được phụ thuộc node bậc
        // thấp hơn hoặc bằng. Nếu không, có thể dựng ra nút không bao giờ mở được.
        if (dep.tier > n.tier) {
          ctx.addIssue({ code: 'custom', message: `${n.id} (bậc ${String(n.tier)}) cần "${r}" bậc cao hơn` });
        }
      }
    }
    // `shardItem` không cần kiểm thiếu khoá: `z.record` với khoá enum đã bắt
    // buộc đủ cả ba nhánh (có test khoá lại hành vi này trong schema.test.ts).
    for (const b of SKILL_BRANCHES) {
      const starters = f.nodes.filter((n) => n.branch === b && n.starter);
      if (starters.length !== 1) {
        ctx.addIssue({ code: 'custom', message: `nhánh ${b} phải có đúng 1 node ★, thấy ${String(starters.length)}` });
      }
    }
  });

export type CharactersFile = z.infer<typeof CharactersFileSchema>;
export type MonstersFile = z.infer<typeof MonstersFileSchema>;
export type Monster = z.infer<typeof MonsterSchema>;
export type ParsedDialogueScene = z.infer<typeof DialogueSceneSchema>;
export type SkillsFile = z.infer<typeof SkillsFileSchema>;
export type SkillNode = z.infer<typeof SkillNodeSchema>;
