import type Phaser from 'phaser';
import {
  damageOf,
  idleCombo,
  isActive,
  isFinisher,
  isLocked,
  stepCombo,
  type ComboConfig,
  type ComboState,
} from '../../rules/combo';
import { CHARGE_SEAL, COMBO, SHURIKEN } from '../constants';
import { animKey } from './playerAnims';
import type { Player } from './Player';

export interface CombatInput {
  readonly attackPressed: boolean;
  readonly shurikenPressed: boolean;
  readonly sealHeld: boolean;
}

export interface SealRelease {
  readonly damage: number;
  readonly stunMs: number;
  readonly selfStunned: boolean;
}

const COMBO_CFG: ComboConfig = {
  length: COMBO.damage.length,
  activeMs: COMBO.activeMs,
  windowMs: COMBO.windowMs,
  recoveryMs: COMBO.recoveryMs,
  damage: COMBO.damage,
};

/**
 * Đánh đấm của người chơi: combo 3 nhát, phi tiêu, Nén Ấn.
 * Mạch combo nằm ở `src/rules/combo.ts` (có test); ở đây chỉ dựng hitbox và hiệu ứng.
 */
export class PlayerCombat {
  readonly hitbox: Phaser.GameObjects.Zone;
  readonly shurikens: Phaser.Physics.Arcade.Group;

  private combo: ComboState = idleCombo;
  private shurikenReadyAt = 0;
  private sealChargeFrom: number | null = null;
  private sealReadyAt = 0;
  private selfStunUntil = 0;
  private swings = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Player,
  ) {
    this.hitbox = scene.add.zone(0, 0, COMBO.hitboxWidth, COMBO.hitboxHeight);
    scene.physics.add.existing(this.hitbox);
    const hb = this.hitbox.body as Phaser.Physics.Arcade.Body;
    hb.setAllowGravity(false);
    hb.enable = false;

    this.shurikens = scene.physics.add.group({ allowGravity: false, maxSize: 12 });
  }

  /**
   * Tăng 1 mỗi khi một nhát BẮT ĐẦU. Scene dùng nó để mỗi nhát chỉ ăn sát thương
   * một lần trên mỗi mục tiêu — hitbox bật 140-200ms, tức 8-12 frame va chạm.
   */
  get swingId(): number {
    return this.swings;
  }

  get comboIndex(): number {
    return this.combo.index;
  }

  /** Nhát hiện tại là nhát kết liễu — dùng để chọn mức juice nặng. */
  get isFinisherSwing(): boolean {
    return isFinisher(this.combo, COMBO_CFG);
  }

  get currentDamage(): number {
    return damageOf(this.combo, COMBO_CFG);
  }

  /** Đang tự choáng do giữ Nén Ấn quá lâu. */
  get isSelfStunned(): boolean {
    return this.scene.time.now < this.selfStunUntil;
  }

  /** Tiến độ tích Nén Ấn, 0..1. Null khi không tích. */
  get sealCharge(): number | null {
    if (this.sealChargeFrom === null) return null;
    const held = this.scene.time.now - this.sealChargeFrom;
    return Math.min(1, held / CHARGE_SEAL.maxChargeMs);
  }

  tick(input: CombatInput): void {
    const now = this.scene.time.now;
    if (this.player.isDead) return;

    if (this.isSelfStunned) {
      this.player.movementLocked = true;
      this.disableHitbox();
      return;
    }

    this.tickCombo(input.attackPressed, now);
    this.tickShuriken(input.shurikenPressed, now);
    this.player.movementLocked = isLocked(this.combo, now);
  }

  private tickCombo(pressed: boolean, now: number): void {
    const result = stepCombo(this.combo, { now, pressed }, COMBO_CFG);
    this.combo = result.state;

    if (result.started !== null) {
      this.swings += 1;
      this.player.play(animKey('attack'), true);
      this.scene.events.emit('combo-swing', result.started);
    }

    if (isActive(this.combo, now)) this.positionHitbox();
    else this.disableHitbox();
  }

  private positionHitbox(): void {
    const body = this.hitbox.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    this.hitbox.setPosition(
      this.player.x + this.player.facing * COMBO.hitboxOffsetX,
      this.player.y,
    );
    body.reset(this.hitbox.x, this.hitbox.y);
    body.setSize(COMBO.hitboxWidth, COMBO.hitboxHeight);
  }

  private disableHitbox(): void {
    (this.hitbox.body as Phaser.Physics.Arcade.Body).enable = false;
  }

  private tickShuriken(pressed: boolean, now: number): void {
    if (!pressed || now < this.shurikenReadyAt) return;
    this.shurikenReadyAt = now + SHURIKEN.cooldownMs;

    const star = this.shurikens.get(
      this.player.x + this.player.facing * 8,
      this.player.y - 8,
    ) as Phaser.Physics.Arcade.Sprite | null;
    if (star === null) return;

    // Phát sự kiện ở đây chứ không phải lúc bấm nút: hết chỗ trong nhóm thì
    // phi tiêu KHÔNG bay ra, phát tiếng lúc đó là nói dối người chơi.
    this.scene.events.emit('shuriken-thrown');
    star.setTexture('shuriken').setActive(true).setVisible(true).setDepth(45);
    const body = star.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.reset(star.x, star.y);
    body.setVelocityX(this.player.facing * SHURIKEN.speed);
    this.scene.time.delayedCall(SHURIKEN.lifetimeMs, () => { this.recycle(star); });
  }

  /**
   * Phaser kiểm tra va chạm theo `body.enable`, KHÔNG theo `active`. Chỉ tắt
   * `active` thì phi tiêu đã thu hồi vẫn là một vùng sát thương vô hình nằm lại
   * giữa màn. Phải tắt hẳn body.
   */
  recycle(star: Phaser.Physics.Arcade.Sprite): void {
    if (!star.active) return;
    star.disableBody(true, true);
  }

  /** Bắt đầu / tiếp tục giữ Nén Ấn. Gọi mỗi frame khi nút đang được giữ. */
  holdSeal(): void {
    const now = this.scene.time.now;
    if (this.isSelfStunned || now < this.sealReadyAt) return;
    this.sealChargeFrom ??= now;
    this.player.movementLocked = true;
  }

  /**
   * Nhả nút. Giữ quá `maxChargeMs` thì TỰ CHOÁNG — rủi ro là thứ khiến chiêu này
   * đáng học thay vì giữ nút vô tội vạ.
   */
  releaseSeal(): SealRelease | null {
    const start = this.sealChargeFrom;
    if (start === null) return null;
    this.sealChargeFrom = null;
    this.player.movementLocked = false;

    const now = this.scene.time.now;
    const held = now - start;

    if (held > CHARGE_SEAL.maxChargeMs) {
      this.sealReadyAt = now + CHARGE_SEAL.cooldownMs;
      this.selfStunUntil = now + CHARGE_SEAL.selfStunMs;
      return { damage: 0, stunMs: 0, selfStunned: true };
    }
    // Bấm hụt thì KHÔNG tính hồi chiêu. Trước đây hồi chiêu đặt trước nhánh
    // này, nên một cái chạm tay hụt — không nổ, không sát thương, không gì cả
    // — vẫn khoá kỹ năng 1,2 giây. Phạt người chơi vì một hành động chưa từng
    // xảy ra.
    if (held < CHARGE_SEAL.minChargeMs) return null;

    this.sealReadyAt = now + CHARGE_SEAL.cooldownMs;

    const t = (held - CHARGE_SEAL.minChargeMs) / (CHARGE_SEAL.maxChargeMs - CHARGE_SEAL.minChargeMs);
    const damage = Math.round(
      CHARGE_SEAL.damageAtMin + (CHARGE_SEAL.damageAtMax - CHARGE_SEAL.damageAtMin) * t,
    );
    return { damage, stunMs: Math.round(CHARGE_SEAL.stunMsAtMax * t), selfStunned: false };
  }

  destroy(): void {
    this.hitbox.destroy();
    this.shurikens.destroy(true);
  }
}
