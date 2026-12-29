import Phaser from 'phaser';
import type { Monster } from '../../data/schema';
import type { EnemyStatus } from '../../rules/types';
import { resolveDamage } from '../../rules/damage';

export interface EnemyBody {
  readonly width: number;
  readonly height: number;
  readonly offsetX: number;
  readonly offsetY: number;
}

export interface EnemyConfig {
  readonly monster: Monster;
  readonly texture: string;
  readonly idleFrame: number;
  readonly tellFrame: number;
  readonly body: EnemyBody;
  readonly allowGravity: boolean;
}

/**
 * Gốc chung của mọi quái: máu, nhận sát thương, choáng, chết.
 * Hành vi riêng nằm ở `think()` mà lớp con ghi đè — gộp hết vào một class thì
 * mỗi lần thêm quái lại phải sửa cùng một chỗ.
 */
export abstract class Enemy extends Phaser.Physics.Arcade.Sprite {
  readonly monster: Monster;
  hp: number;
  facing: 1 | -1 = -1;

  private stunnedUntil = 0;
  private slowedUntil = 0;
  private enragedUntil = 0;
  private dead = false;

  protected readonly cfg: EnemyConfig;

  constructor(scene: Phaser.Scene, x: number, y: number, cfg: EnemyConfig) {
    super(scene, x, y, cfg.texture, cfg.idleFrame);
    this.cfg = cfg;
    this.monster = cfg.monster;
    this.hp = cfg.monster.maxHp;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(40);
    const b = this.arcade();
    b.setSize(cfg.body.width, cfg.body.height);
    b.setOffset(cfg.body.offsetX, cfg.body.offsetY);
    b.setAllowGravity(cfg.allowGravity);
    this.setOrigin(0.5, 1);
  }

  protected arcade(): Phaser.Physics.Arcade.Body {
    return this.body as Phaser.Physics.Arcade.Body;
  }

  get isDead(): boolean {
    return this.dead;
  }

  get isStunned(): boolean {
    return this.scene.time.now < this.stunnedUntil;
  }

  get isEnraged(): boolean {
    return this.scene.time.now < this.enragedUntil;
  }

  /** Trạng thái để tính tỉ lệ bắt (`src/rules/capture.ts`). */
  get status(): EnemyStatus {
    const now = this.scene.time.now;
    return {
      stunned: now < this.stunnedUntil,
      rooted: false,
      slowed: now < this.slowedUntil,
    };
  }

  /** Giáp theo tỉ lệ — công thức ở `src/rules/damage.ts` (có test). */
  protected mitigate(amount: number, _fromX: number): number {
    return resolveDamage({ amount, def: this.monster.def });
  }

  /** Trả về sát thương THỰC đã ăn, hoặc 0 nếu đòn bị bỏ qua. */
  takeDamage(amount: number, fromX: number): number {
    if (this.dead) return 0;
    const dealt = this.mitigate(amount, fromX);
    this.hp = Math.max(0, this.hp - dealt);
    if (this.hp === 0) this.kill();
    return dealt;
  }

  /** Đẩy lùi theo hướng ra xa `fromX`. Dùng cho nhát kết liễu (docs/02 §2.1). */
  knockback(fromX: number, pixels: number): void {
    if (this.dead) return;
    const dir = this.x >= fromX ? 1 : -1;
    this.setVelocityX(dir * pixels * 8);
  }

  stun(durationMs: number): void {
    if (this.dead) return;
    this.stunnedUntil = Math.max(this.stunnedUntil, this.scene.time.now + durationMs);
    this.arcade().setVelocityX(0);
  }

  slow(durationMs: number): void {
    if (this.dead) return;
    this.slowedUntil = Math.max(this.slowedUntil, this.scene.time.now + durationMs);
  }

  /** Bắt hụt -> quái cuồng nộ, nhanh và hung hơn trong `durationMs` (docs/02 §4.4). */
  enrage(durationMs: number): void {
    if (this.dead) return;
    this.enragedUntil = Math.max(this.enragedUntil, this.scene.time.now + durationMs);
  }

  protected speedScale(): number {
    if (this.isEnraged) return 1.4;
    return this.status.slowed ? 0.5 : 1;
  }

  protected faceToward(targetX: number): void {
    this.facing = targetX >= this.x ? 1 : -1;
    this.setFlipX(this.facing > 0);
  }

  /** Bị bắt: biến mất không rơi đồ, không cộng điểm — khác hẳn bị hạ. */
  captured(): void {
    this.dead = true;
    this.emit('enemy-captured', this);
    this.destroy();
  }

  protected kill(): void {
    if (this.dead) return;
    this.dead = true;
    this.arcade().setVelocity(0, 0);
    this.emit('enemy-died', this);
    this.scene.time.delayedCall(120, () => { this.destroy(); });
  }

  /** Gọi mỗi frame. Lớp con cài hành vi ở đây. */
  tick(playerX: number, playerY: number, now: number): void {
    if (this.dead) return;
    if (this.isStunned) {
      this.arcade().setVelocityX(0);
      this.setFrame(this.cfg.idleFrame);
      return;
    }
    this.think(playerX, playerY, now);
  }

  protected abstract think(playerX: number, playerY: number, now: number): void;
}
