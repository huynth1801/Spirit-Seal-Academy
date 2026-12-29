import Phaser from 'phaser';
import { attemptCapture, type CaptureInput } from '../../rules/capture';
import { hasNode } from '../../rules/skills';
import { addItem, itemCount, recruitCompanion, type GameState } from '../../rules/progression';
import type { Rng } from '../../rules/rng';
import type { Juice } from '../Juice';
import type { Hud } from '../ui/Hud';
import { type Enemy } from './Enemy';
import { LangAmBoss } from './LangAm';

/** Tầm ném ngọc, tính bằng pixel. */
export const GEM_RANGE_PX = 72;

/** Những gì luồng bắt quái cần mượn từ scene — giữ hẹp để test và tái dùng được. */
export interface GemCaptureContext {
  readonly playerX: number;
  readonly playerY: number;
  readonly enemies: Iterable<Enemy>;
  readonly rng: Rng;
  readonly hud: Hud;
  readonly juice: Juice;
}

export interface GemCaptureResult {
  readonly state: GameState;
  /**
   * State có đổi không. Đồng nghĩa "đã tiêu một viên Ngọc Thường", vì ngọc chỉ
   * bị trừ khi cú ném thật sự diễn ra.
   */
  readonly changed: boolean;
  /** Bắt được hay ném hụt. `changed` đúng cho CẢ HAI nên không thay được nó. */
  readonly caught: boolean;
}

/** Quái gần nhất trong tầm ném. `null` nếu không có con nào. */
export function nearestCapturable(ctx: GemCaptureContext): Enemy | null {
  let best: Enemy | null = null;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const enemy of ctx.enemies) {
    if (enemy.isDead) continue;
    const d = Phaser.Math.Distance.Between(ctx.playerX, ctx.playerY, enemy.x, enemy.y);
    if (d > GEM_RANGE_PX || d >= bestDist) continue;
    best = enemy;
    bestDist = d;
  }
  return best;
}

function recruit(state: GameState, enemy: Enemy, ctx: GemCaptureContext): GameState {
  const { state: next, sentToStable } = recruitCompanion(state, {
    instanceId: `${enemy.monster.id}-${Date.now().toString(36)}`,
    monsterId: enemy.monster.id,
    nickname: null,
    element: enemy.monster.element,
    level: 1,
    bond: 0,
    bondFloor: 0,
  });
  ctx.hud.toast(
    sentToStable
      ? `Bắt được ${enemy.monster.name}! Đội đã đủ — gửi vào Chuồng.`
      : `Bắt được ${enemy.monster.name}! Đã vào đội.`,
    2_400,
  );
  ctx.juice.impact('heavy');
  enemy.captured();
  return next;
}

/**
 * Một lần ném Ngọc Thường. Luật xác suất nằm ở `rules/capture.ts`; ở đây chỉ nối
 * luật với thế giới game.
 *
 * Ngọc chỉ bị trừ khi cú ném THẬT SỰ diễn ra. Trừ trước rồi mới kiểm tra điều
 * kiện là ăn cướp của người chơi — đã từng là lỗi thật trong bản đầu.
 */
export function throwGem(state: GameState, ctx: GemCaptureContext): GemCaptureResult {
  if (itemCount(state, 'ngoc_thuong') <= 0) {
    ctx.hud.toast('Hết Ngọc Thường');
    return { state, changed: false, caught: false };
  }

  const target = nearestCapturable(ctx);
  if (target === null) {
    ctx.hud.toast('Không có mục tiêu đủ yếu để bắt');
    return { state, changed: false, caught: false };
  }

  const input: CaptureInput = {
    rarity: target.monster.rarity,
    hp: target.hp,
    maxHp: target.monster.maxHp,
    status: target.status,
    gem: 'ngoc_thuong',
    gemElementMatches: true,
    finisherMatchedElement: false,
    // L6 Phong Ấn Thủ: Choáng cộng +3500bp thay vì +2000bp (docs/02 §3.3).
    // Trước đây ghim cứng `false`, nên node then chốt của build bắt quái không
    // có tác dụng gì dù người chơi đã mở.
    hasPhongAnThu: hasNode(state, 'L6'),
    isStoryBoss: target instanceof LangAmBoss,
  };

  const result = attemptCapture(input, ctx.rng);
  if (result.outcome === 'blocked') {
    ctx.hud.toast(
      result.reason === 'story_boss' ? 'Không bắt được Boss cốt truyện' : 'Quái còn quá khoẻ',
    );
    return { state, changed: false, caught: false };
  }

  const spent = addItem(state, 'ngoc_thuong', -1);
  if (result.outcome === 'caught') {
    return { state: recruit(spent, target, ctx), changed: true, caught: true };
  }

  target.enrage(result.enrageMs);
  ctx.hud.toast(`Hụt! (${String(Math.round(result.rateBp / 100))}%) — nó nổi giận`);
  ctx.juice.shake('medium');
  return { state: spent, changed: true, caught: false };
}
