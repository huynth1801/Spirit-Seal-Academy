import Phaser from 'phaser';

/** Cột Phong Ấn — đập đủ số nhát thì vỡ, mở nhịp tiếp theo của màn (docs/03 §Map 1). */
export class SealPillar extends Phaser.Physics.Arcade.Sprite {
  readonly pillarIndex: number;
  readonly sceneIdOnBreak: string | null;
  private hitsLeft: number;
  private broken = false;
  private lastHitAt = 0;

  /** Chặn một nhát combo ăn nhiều lần do hitbox chồng frame. */
  private static readonly HIT_COOLDOWN_MS = 220;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    opts: { readonly index: number; readonly hits: number; readonly sceneId: string | null },
  ) {
    super(scene, x, y, 'seal_pillar', 0);
    this.pillarIndex = opts.index;
    this.hitsLeft = opts.hits;
    this.sceneIdOnBreak = opts.sceneId;

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setOrigin(0.5, 1).setDepth(35);
    this.refreshBody();
  }

  get isBroken(): boolean {
    return this.broken;
  }

  /** Trả về true nếu nhát này thực sự ăn (false khi còn trong thời gian chờ). */
  hit(now: number): boolean {
    if (this.broken || now - this.lastHitAt < SealPillar.HIT_COOLDOWN_MS) return false;
    this.lastHitAt = now;
    this.hitsLeft -= 1;

    const total = this.frame.texture.frameTotal - 1;
    const damaged = Math.min(total - 1, total - 1 - this.hitsLeft);
    this.setFrame(Math.max(0, damaged));

    if (this.hitsLeft <= 0) this.breakApart();
    return true;
  }

  private breakApart(): void {
    this.broken = true;
    this.emit('pillar-broken', this);
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      y: this.y + 4,
      duration: 220,
      onComplete: () => { this.destroy(); },
    });
  }
}

/** Lồng giam tiền bối. Mở ra khi hạ mini-boss. */
export class Cage extends Phaser.Physics.Arcade.Sprite {
  readonly characterId: string;
  readonly sceneId: string | null;
  private opened = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    opts: { readonly characterId: string; readonly sceneId: string | null },
  ) {
    super(scene, x, y, 'cage', 0);
    this.characterId = opts.characterId;
    this.sceneId = opts.sceneId;
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setOrigin(0.5, 1).setDepth(36);
    this.refreshBody();
  }

  get isOpen(): boolean {
    return this.opened;
  }

  open(): void {
    if (this.opened) return;
    this.opened = true;
    this.setFrame(1);
    this.emit('cage-opened', this);
  }
}
