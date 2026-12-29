import Phaser from 'phaser';
import { PLAYER } from '../constants';
import { animKey, PLAYER_TEXTURE, registerPlayerAnims } from './playerAnims';

export interface PlayerInput {
  readonly left: boolean;
  readonly right: boolean;
  readonly down: boolean;
  /** Vừa bấm ở frame này (dùng cho đệm nhảy). */
  readonly jumpJustPressed: boolean;
  /** Đang giữ nút nhảy (dùng cho nhảy ngắn). */
  readonly jumpHeld: boolean;
}

export type PlayerState = 'idle' | 'run' | 'air' | 'hurt' | 'dead';

/** Di chuyển + máu của người chơi. Đánh đấm tách sang `PlayerCombat`. */
export class Player extends Phaser.Physics.Arcade.Sprite {
  hp: number = PLAYER.maxHp;
  facing: 1 | -1 = 1;
  /** Combat khoá di chuyển trong lúc ra đòn. */
  movementLocked = false;

  private lastGroundedAt = 0;
  private jumpBufferedAt = Number.NEGATIVE_INFINITY;
  private invulnerableUntil = 0;
  private hurtUntil = 0;
  private dropThroughUntil = 0;
  // `state` là thuộc tính sẵn có của Phaser.GameObject -> dùng tên khác để không đè.
  private phase: PlayerState = 'idle';

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, PLAYER_TEXTURE, 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    registerPlayerAnims(scene.anims);
    this.setDepth(50);
    this.body9().setSize(PLAYER.bodyWidth, PLAYER.bodyHeight);
    this.body9().setOffset(PLAYER.bodyOffsetX, PLAYER.bodyOffsetY);
    this.setCollideWorldBounds(true);
    this.play(animKey('idle'));
  }

  /** Thân vật lý đã hẹp kiểu — `this.body` là union nên phải thu hẹp một lần. */
  private body9(): Phaser.Physics.Arcade.Body {
    return this.body as Phaser.Physics.Arcade.Body;
  }

  get isDead(): boolean {
    return this.phase === 'dead';
  }

  get isInvulnerable(): boolean {
    return this.scene.time.now < this.invulnerableUntil;
  }

  /** Đang tụt qua bục gỗ — scene dùng cờ này để tạm bỏ va chạm bục một chiều. */
  get isDroppingThrough(): boolean {
    return this.scene.time.now < this.dropThroughUntil;
  }

  /** Gọi mỗi frame từ scene. Không tên là `update` vì Phaser tự gọi `update` với chữ ký khác. */
  tick(input: PlayerInput): void {
    if (this.phase === 'dead') return;

    const body = this.body9();
    const now = this.scene.time.now;
    const grounded = body.blocked.down || body.touching.down;
    if (grounded) this.lastGroundedAt = now;
    if (input.jumpJustPressed) this.jumpBufferedAt = now;

    if (now < this.hurtUntil) {
      this.setPhase('hurt');
      return;
    }

    if (this.movementLocked) {
      if (grounded) body.setVelocityX(0);
      return;
    }

    this.applyHorizontal(input, body);
    this.applyJump(input, body, now, grounded);
    this.updateAnimation(body, grounded);
  }

  private applyHorizontal(input: PlayerInput, body: Phaser.Physics.Arcade.Body): void {
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    body.setVelocityX(dir * PLAYER.runSpeed);
    if (dir !== 0) {
      this.facing = dir > 0 ? 1 : -1;
      this.setFlipX(this.facing < 0);
    }
  }

  private applyJump(
    input: PlayerInput,
    body: Phaser.Physics.Arcade.Body,
    now: number,
    grounded: boolean,
  ): void {
    const coyoteOk = now - this.lastGroundedAt <= PLAYER.coyoteMs;
    const bufferOk = now - this.jumpBufferedAt <= PLAYER.jumpBufferMs;

    if (bufferOk && coyoteOk) {
      // Xuống + Nhảy = tụt xuyên bục gỗ, chứ không phải nhảy lên.
      if (input.down && grounded) {
        this.dropThroughUntil = now + 220;
      } else {
        body.setVelocityY(PLAYER.jumpVelocity);
      }
      this.jumpBufferedAt = Number.NEGATIVE_INFINITY;
      this.lastGroundedAt = Number.NEGATIVE_INFINITY;
      return;
    }

    // Nhả nút sớm trong lúc đang bay lên => cắt đà, thành cú nhảy ngắn.
    if (!input.jumpHeld && body.velocity.y < 0) {
      body.setVelocityY(body.velocity.y * PLAYER.shortHopMultiplier);
    }
  }

  private updateAnimation(body: Phaser.Physics.Arcade.Body, grounded: boolean): void {
    if (!grounded) {
      this.setPhase('air');
      this.playIfDifferent(animKey('jump'));
      return;
    }
    if (body.velocity.x !== 0) {
      this.setPhase('run');
      this.playIfDifferent(animKey('run'));
      return;
    }
    this.setPhase('idle');
    this.playIfDifferent(animKey('idle'));
  }

  private playIfDifferent(key: string): void {
    if (this.anims.currentAnim?.key !== key) this.play(key, true);
  }

  private setPhase(next: PlayerState): void {
    this.phase = next;
  }

  /** Trả về true nếu thật sự mất máu (false khi đang bất tử sau đòn trước). */
  takeDamage(amount: number, fromX: number): boolean {
    if (this.isDead || this.isInvulnerable) return false;

    this.hp = Math.max(0, this.hp - amount);
    const now = this.scene.time.now;
    this.invulnerableUntil = now + PLAYER.invulnerableMs;
    this.hurtUntil = now + 260;
    this.movementLocked = false;

    const away = this.x >= fromX ? 1 : -1;
    this.body9().setVelocity(away * PLAYER.knockbackX, PLAYER.knockbackY);
    this.playIfDifferent(animKey('hurt'));

    if (this.hp === 0) this.die();
    return true;
  }

  heal(amount: number): void {
    if (this.isDead) return;
    this.hp = Math.min(PLAYER.maxHp, this.hp + amount);
  }

  private die(): void {
    this.setPhase('dead');
    this.body9().setVelocity(0, 0);
    this.emit('player-died');
  }

  /** Hồi sinh tại mốc an toàn sau khi rơi khỏi map. */
  respawnAt(x: number, y: number): void {
    this.setPosition(x, y);
    this.body9().setVelocity(0, 0);
    this.invulnerableUntil = this.scene.time.now + PLAYER.invulnerableMs;
    this.hurtUntil = 0;
    this.movementLocked = false;
    if (this.phase !== 'dead') this.setPhase('idle');
  }
}
