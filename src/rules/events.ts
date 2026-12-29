import {
  allowTaming,
  isMapId,
  markBossCleared,
  markRescued,
  markSeen,
  setObjective,
  unlockBranch,
  unlockFeature,
  unlockMap,
  type GameState,
} from './progression';
import type { SkillBranchId } from './types';

/**
 * Diễn giải `triggerEvent` của hộp thoại thành thay đổi state.
 * Quy ước "verb:target" — docs/04-hoi-thoai.md §4.
 *
 * Sự kiện nào đổi state thì xử lý ở đây; sự kiện nào chỉ là tín hiệu cho lớp render
 * (rung màn, spawn wave, đổi pha boss) thì trả ra `effects` để `src/game/` tự lo.
 * Sự kiện lạ KHÔNG văng lỗi — thoại là dữ liệu, không được làm sập game.
 */

export interface TriggerEffect {
  readonly verb: string;
  readonly target: string | null;
}

export interface ApplyEventResult {
  readonly state: GameState;
  readonly effects: readonly TriggerEffect[];
  readonly unknown: readonly string[];
}

/** `unlock_skill_branch_fire` -> `fire`. Ba nhánh khai báo rời nên map thẳng cho rõ. */
const BRANCH_VERBS: Readonly<Record<string, SkillBranchId>> = {
  unlock_skill_branch_fire: 'fire',
  unlock_skill_branch_wind: 'wind',
  unlock_skill_branch_thunder: 'thunder',
};

/** Verb chỉ là tín hiệu cho lớp render, không đụng tới state. */
const PASSTHROUGH_VERBS: ReadonlySet<string> = new Set([
  'spawn_wave',
  'boss_start',
  'boss_reveal',
  'boss_phase',
  'cage_break',
  'enemy_enrage',
  'send_to_stable',
  'return_to_hub',
  'open_ui',
  'ending_tone',
  'bond_tier',
]);

export function parseTrigger(raw: string): TriggerEffect {
  const idx = raw.indexOf(':');
  if (idx < 0) return { verb: raw, target: null };
  return { verb: raw.slice(0, idx), target: raw.slice(idx + 1) };
}

function applyOne(state: GameState, raw: string): { state: GameState; effect: TriggerEffect | null; known: boolean } {
  const effect = parseTrigger(raw);
  const { verb, target } = effect;

  // `BRANCH_VERBS[verb]` với verb = "constructor" / "toString" sẽ moi ra hàm từ
  // prototype và nhét vào danh sách nhánh đã mở -> hỏng save. Chỉ nhận key thật.
  const branch = Object.hasOwn(BRANCH_VERBS, verb) ? BRANCH_VERBS[verb] : undefined;
  if (branch !== undefined) return { state: unlockBranch(state, branch), effect: null, known: true };

  switch (verb) {
    case 'objective_set':
      return { state: setObjective(state, target), effect: null, known: true };

    case 'unlock_map':
      return target !== null && isMapId(target)
        ? { state: unlockMap(state, target), effect: null, known: true }
        : { state, effect: null, known: false };

    case 'unlock_feature': {
      if (target === null) return { state, effect: null, known: false };
      // Một node mở nhiều tính năng cùng lúc: "awakening,elite_rematch,hero_codex"
      const next = target.split(',').reduce((s, f) => unlockFeature(s, f.trim()), state);
      return { state: next, effect: null, known: true };
    }

    case 'unlock_taming':
      return target === null
        ? { state, effect: null, known: false }
        : { state: allowTaming(state, target), effect: null, known: true };

    case 'boss_defeated':
      return { state: markBossCleared(markRescued(state, 'map4_dinh_phong_an'), 'map4_dinh_phong_an'), effect, known: true };

    case 'tutorial_shown':
    case 'hint_shown':
      return target === null
        ? { state, effect: null, known: false }
        : { state: markSeen(state, `${verb}:${target}`), effect: null, known: true };

    default:
      return PASSTHROUGH_VERBS.has(verb)
        ? { state, effect, known: true }
        : { state, effect, known: false };
  }
}

export function applyTriggerEvents(state: GameState, raws: readonly string[]): ApplyEventResult {
  let next = state;
  const effects: TriggerEffect[] = [];
  const unknown: string[] = [];

  for (const raw of raws) {
    const r = applyOne(next, raw);
    next = r.state;
    if (r.effect !== null) effects.push(r.effect);
    if (!r.known) unknown.push(raw);
  }

  return { state: next, effects, unknown };
}
