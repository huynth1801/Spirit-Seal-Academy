import type Phaser from 'phaser';
import { Enemy, type EnemyConfig } from './Enemy';

/** Số nhịp của từng hành vi. Telegraph phải đủ dài để ĐỌC được — docs/02 §2. */
export const CHARGER = {
  sightRange: 86,
  patrolSpeed: 36,
  /** 0.25s "rùng mình" trước khi lao — docs/05 bảng Cuồng Thử. */
  telegraphMs: 250,
  dashSpeed: 210,
  dashMs: 460,
  recoverMs: 420,
  contactDamage: 12,
} as const;

export const GUARD = {
  sightRange: 120,
  walkSpeed: 28,
  guardRange: 42,
  /** 0.4s cúi người trước khi dựng khiên. */
  telegraphMs: 400,
  /** Chắn phía trước giảm 70% sát thương — muốn ăn đủ thì phải đánh sau lưng. */
  frontMitigationBp: 7_000,
  /**
   * Đang dựng khiên mà người chơi vòng ra sau thì phải mất bấy nhiêu lâu nó
   * mới quay lại được.
   *
   * Không có độ trễ này thì `faceToward` chạy mỗi khung, Trúc Linh luôn úp mặt
   * vào người chơi, và giáp hướng trước thành bất khả xâm phạm — tức là xoá
   * sạch bài học "đỡ khác né, phải vòng ra sau" mà con quái này sinh ra để dạy.
   * Nhưng cũng không thể là vô hạn, kẻo đứng sau lưng là chém miễn phí mãi.
   */
  turnDelayMs: 600,
  contactDamage: 8,
} as const;

export const FLYER = {
  driftSpeed: 44,
  bobAmplitude: 14,
  bobPeriodMs: 1_600,
  contactDamage: 7,
} as const;

type ChargerPhase = 'patrol' | 'telegraph' | 'dash' | 'recover';

/** Cuồng Thử — lao thẳng sau cú rùng mình. Quái dạy người chơi đọc telegraph. */
export class ChargerEnemy extends Enemy {
  private phase: ChargerPhase = 'patrol';
  private phaseUntil = 0;
  private patrolDir: 1 | -1 = -1;

  constructor(scene: Phaser.Scene, x: number, y: number, cfg: EnemyConfig) {
    super(scene, x, y, cfg);
    this.playWalk();
  }

  protected think(playerX: number, _playerY: number, now: number): void {
    const body = this.arcade();
    const dist = Math.abs(playerX - this.x);

    switch (this.phase) {
      case 'patrol': {
        if (dist <= CHARGER.sightRange) {
          this.faceToward(playerX);
          this.enter('telegraph', now + CHARGER.telegraphMs);
          this.poseFrame(this.cfg.tellFrame);
          body.setVelocityX(0);
          return;
        }
        if (body.blocked.left) this.patrolDir = 1;
        if (body.blocked.right) this.patrolDir = -1;
        this.faceToward(this.x + this.patrolDir);
        body.setVelocityX(this.patrolDir * CHARGER.patrolSpeed * this.speedScale());
        this.playWalk();
        return;
      }
      case 'telegraph': {
        // Rung nhẹ tại chỗ: tín hiệu nhìn thấy được chứ không chỉ là đổi frame.
        this.setX(this.x + (now % 60 < 30 ? 0.4 : -0.4));
        if (now >= this.phaseUntil) {
          this.enter('dash', now + CHARGER.dashMs);
          body.setVelocityX(this.facing * CHARGER.dashSpeed * this.speedScale());
        }
        return;
      }
      case 'dash': {
        this.playWalk();
        if (now >= this.phaseUntil || body.blocked.left || body.blocked.right) {
          this.enter('recover', now + CHARGER.recoverMs);
          body.setVelocityX(0);
        }
        return;
      }
      case 'recover': {
        if (now >= this.phaseUntil) this.enter('patrol', 0);
        return;
      }
      default: {
        const exhaustive: never = this.phase;
        throw new Error(`Trạng thái Cuồng Thử lạ: ${String(exhaustive)}`);
      }
    }
  }

  private enter(phase: ChargerPhase, until: number): void {
    this.phase = phase;
    this.phaseUntil = until;
  }

  get isDashing(): boolean {
    return this.phase === 'dash';
  }

  get contactDamage(): number {
    return this.phase === 'dash' ? CHARGER.contactDamage : Math.ceil(CHARGER.contactDamage / 2);
  }
}

/** Trúc Linh — chắn trước mặt. Dạy người chơi rằng "đỡ" khác "né": phải vòng ra sau. */
export class GuardEnemy extends Enemy {
  private guarding = false;
  private guardSince = 0;
  /** Lúc người chơi bắt đầu đứng sau lưng. `null` nghĩa là đang ở phía trước. */
  private behindSince: number | null = null;

  /**
   * Xoay mặt theo người chơi, nhưng khi ĐANG THỦ thì phải chậm — xem
   * `GUARD.turnDelayMs`.
   */
  private faceWithGuardDelay(playerX: number, now: number): void {
    if (!this.guarding) {
      this.behindSince = null;
      this.faceToward(playerX);
      return;
    }
    const ởSauLưng = Math.sign(playerX - this.x) !== this.facing;
    if (!ởSauLưng) {
      this.behindSince = null;
      return;
    }
    this.behindSince ??= now;
    if (now - this.behindSince >= GUARD.turnDelayMs) {
      this.behindSince = null;
      this.faceToward(playerX);
    }
  }

  protected think(playerX: number, _playerY: number, now: number): void {
    const body = this.arcade();
    const dist = Math.abs(playerX - this.x);
    this.faceWithGuardDelay(playerX, now);

    if (dist <= GUARD.guardRange) {
      if (!this.guarding) {
        this.guarding = true;
        this.guardSince = now;
      }
      body.setVelocityX(0);
      // Khiên chỉ thực sự dựng SAU telegraph — có cửa sổ để đánh phủ đầu.
      if (now - this.guardSince >= GUARD.telegraphMs) this.poseFrame(this.cfg.tellFrame);
      else this.playWalk();
      return;
    }

    this.guarding = false;
    this.playWalk();
    body.setVelocityX(dist <= GUARD.sightRange ? this.facing * GUARD.walkSpeed * this.speedScale() : 0);
  }

  get isGuarding(): boolean {
    return this.guarding && this.scene.time.now - this.guardSince >= GUARD.telegraphMs;
  }

  get contactDamage(): number {
    return GUARD.contactDamage;
  }

  /** Đánh vào mặt khiên thì bị giảm mạnh; đánh sau lưng ăn đủ. */
  protected override mitigate(amount: number, fromX: number): number {
    const fromFront = (fromX - this.x) * this.facing > 0;
    const base = super.mitigate(amount, fromX);
    if (!this.isGuarding || !fromFront) return base;
    return Math.max(1, Math.floor((base * (10_000 - GUARD.frontMitigationBp)) / 10_000));
  }
}

/** Diệm Huỳnh — bay lượn quấy rối lúc phá Cột Ấn 2. Không rơi, không chắn, chỉ gây rối. */
export class FlyerEnemy extends Enemy {
  private readonly baseY: number;
  private readonly phaseOffset: number;

  constructor(scene: Phaser.Scene, x: number, y: number, cfg: EnemyConfig) {
    super(scene, x, y, cfg);
    this.baseY = y;
    this.phaseOffset = (x * 37) % FLYER.bobPeriodMs;
  }

  protected think(playerX: number, _playerY: number, now: number): void {
    this.faceToward(playerX);
    const body = this.arcade();
    body.setVelocityX(this.facing * FLYER.driftSpeed * this.speedScale());
    const t = ((now + this.phaseOffset) % FLYER.bobPeriodMs) / FLYER.bobPeriodMs;
    this.setY(this.baseY + Math.sin(t * Math.PI * 2) * FLYER.bobAmplitude);
    this.playWalk();
  }

  get contactDamage(): number {
    return FLYER.contactDamage;
  }
}
