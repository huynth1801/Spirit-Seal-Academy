import type Phaser from 'phaser';
import {
  consumeSwipe,
  hasLiveSwipe,
  initialBossState,
  isOpening,
  stepBossPattern,
  type BossPatternConfig,
  type BossPatternState,
} from '../../rules/bossPattern';
import { Enemy, type EnemyConfig } from './Enemy';
import { resolveDamage } from '../../rules/damage';

/**
 * Lang Ám — mini-boss Màn 1.
 *
 * Mạch combo nằm ở `src/rules/bossPattern.ts` (hàm thuần, có test). Class này chỉ lo
 * phần Phaser: di chuyển, đổi frame, nhân sát thương lúc hở. Nhờ vậy luật "3 nhát rồi
 * hụt nhịp 0.6s" — thứ Hỏa Lang hứa với người chơi trong thoại — được test headless.
 */
export const LANG_AM: BossPatternConfig & {
  readonly approachSpeed: number;
  readonly openingDamageMultBp: number;
  readonly swipeDamage: number;
  readonly swipeReach: number;
} = {
  engageRange: 54,
  windupMs: 320,
  swipeMs: 180,
  betweenSwipesMs: 140,
  swipeCount: 3,
  openingMs: 600,
  recoverMs: 500,
  approachSpeed: 86,
  /** Đánh trúng lúc hở: ×1.6 — phần thưởng cho việc ĐẾM nhát thay vì bấm loạn. */
  openingDamageMultBp: 16_000,
  swipeDamage: 22,
  swipeReach: 40,
};

export class LangAmBoss extends Enemy {
  private pattern: BossPatternState = initialBossState;

  constructor(scene: Phaser.Scene, x: number, y: number, cfg: EnemyConfig) {
    super(scene, x, y, cfg);
    this.setDepth(45);
  }

  /** Đang ở cửa sổ hụt nhịp — HUD dùng cờ này để nhắc người chơi phản công. */
  get isOpen(): boolean {
    return isOpening(this.pattern);
  }

  get hasLiveSwipe(): boolean {
    return hasLiveSwipe(this.pattern);
  }

  get swipeDamage(): number {
    return LANG_AM.swipeDamage;
  }

  get swipeReach(): number {
    return LANG_AM.swipeReach;
  }

  consumeSwipe(): void {
    this.pattern = consumeSwipe(this.pattern);
  }

  protected think(playerX: number, _playerY: number, now: number): void {
    const distance = Math.abs(playerX - this.x);
    const before = this.pattern.phase;
    this.pattern = stepBossPattern(this.pattern, { now, distance }, LANG_AM);

    const body = this.arcade();
    if (this.pattern.phase === 'approach') {
      this.faceToward(playerX);
      body.setVelocityX(this.facing * LANG_AM.approachSpeed * this.speedScale());
    } else {
      body.setVelocityX(0);
      if (this.pattern.phase === 'windup') this.faceToward(playerX);
    }

    if (this.pattern.phase !== before) {
      if (this.isOpen) this.poseFrame(this.cfg.tellFrame);
      else this.playWalk();
      if (this.isOpen) this.emit('boss-opening', this);
    }
  }

  /** Đánh trúng lúc hụt nhịp thì đau hơn hẳn. */
  protected override mitigate(amount: number, fromX: number): number {
    // Thưởng hở sườn nhân TRƯỚC khi trừ giáp. Nhân sau thì sàn "tối thiểu 1"
    // nuốt mất phần thưởng và cả cơ chế hở sườn thành vô nghĩa.
    if (!this.isOpen) return super.mitigate(amount, fromX);
    return resolveDamage({
      amount,
      def: this.monster.def,
      multiplierBp: LANG_AM.openingDamageMultBp,
    });
  }

}
