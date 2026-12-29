import Phaser from 'phaser';
import type { Monster } from '../../data/schema';
import type { EnemyStatus } from '../../rules/types';
import { resolveDamage } from '../../rules/damage';
import { enemyWalkAnimKey, registerEnemyAnims } from './enemyAnims';
import { HIT_FEEDBACK, FELL_OUT_MARGIN } from '../constants';

/** Quái khựng lại bao lâu sau mỗi nhát trúng, tính bằng mili giây. */
export const ENEMY_HURT_MS = HIT_FEEDBACK.hurtMs;
/** Vận tốc đẩy lùi mỗi nhát trúng (px/s). Nhát kết liễu dùng `knockback()` mạnh hơn. */
export const ENEMY_HIT_KNOCKBACK = HIT_FEEDBACK.knockbackX;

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
  readonly hurtFrame: number;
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
  private hurtUntil = 0;
  private slowedUntil = 0;
  private enragedUntil = 0;
  private dead = false;

  protected readonly cfg: EnemyConfig;

  /** Chỗ sinh ban đầu, để đưa về khi lỡ rơi khỏi thế giới. */
  private readonly spawnX: number;
  private readonly spawnY: number;

  constructor(scene: Phaser.Scene, x: number, y: number, cfg: EnemyConfig) {
    super(scene, x, y, cfg.texture, cfg.idleFrame);
    this.cfg = cfg;
    this.spawnX = x;
    this.spawnY = y;
    this.monster = cfg.monster;
    this.hp = cfg.monster.maxHp;

    registerEnemyAnims(scene.anims, cfg.texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(40);
    this.applyBodyConfig();
    this.setOrigin(0.5, 1);
  }

  /**
   * Đặt lại kích thước thân và cờ trọng lực theo cấu hình.
   *
   * PHẢI gọi lại sau khi thêm quái vào nhóm vật lý. `physics.add.group()` của
   * Phaser áp bộ mặc định của nhóm lên thân MỌI đứa con lúc `add()`, và mặc
   * định `allowGravity` của nó là `true` — nó ghi đè đúng cái cờ `false` mà
   * constructor vừa đặt cho quái bay.
   *
   * Lỗi này nấp rất kỹ: `think()` của quái bay gọi `setY()` mỗi khung nên nó
   * vẫn trông như đang lơ lửng, trong khi vận tốc rơi âm thầm tích tới hơn
   * 2000 px/s. Chỉ cần một khung không chạy `think()` — đang chiếu thoại, hay
   * đang khựng vì trúng đòn — là nó rơi thẳng khỏi màn.
   */
  applyBodyConfig(): void {
    const b = this.arcade();
    b.setSize(this.cfg.body.width, this.cfg.body.height);
    b.setOffset(this.cfg.body.offsetX, this.cfg.body.offsetY);
    b.setAllowGravity(this.cfg.allowGravity);
    if (!this.cfg.allowGravity) b.setVelocityY(0);
    // Giống người chơi: không lọt qua mép trái/phải/trên bản đồ. Thiếu cái này
    // thì con quái lao quá mép trái sẽ rơi mãi mãi — đã đo thấy nó ở x=-60,
    // y=1147 trong khi bản đồ chỉ cao 320.
    b.setCollideWorldBounds(true);
  }

  /**
   * Rơi xuống vực thì ĐƯA VỀ CHỖ SINH, không giết.
   *
   * Giết sẽ tặng không nguyên liệu rơi ra cho một cú ngã mà người chơi chẳng
   * làm gì; xoá hẳn thì một ngày nào đó boss ngã xuống vực là màn không bao
   * giờ qua được. Đưa về chỗ sinh không sai ở cả hai hướng.
   */
  private recoverIfFellOut(): void {
    const floor = this.scene.physics.world.bounds.bottom + FELL_OUT_MARGIN;
    if (this.y <= floor) return;
    this.setPosition(this.spawnX, this.spawnY);
    this.arcade().setVelocity(0, 0);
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
    if (this.hp === 0) {
      this.kill();
      return dealt;
    }
    if (dealt > 0) this.react(fromX);
    return dealt;
  }

  /**
   * Phản ứng khi trúng đòn: đổi dáng, bật ngược, khựng lại.
   *
   * Trước đây chỉ có mỗi cú chớp trắng 120ms do scene gọi, còn quái thì vẫn đi
   * tiếp như không có gì — nên trận đánh trông như hai hình dán chồng lên nhau.
   * Ba tín hiệu cùng lúc mới ra được cảm giác "ăn đòn":
   *   dáng  — khung `hurt` bẹt xuống, đọc được cả khi đang bị phủ chớp trắng
   *   lực   — bật ngược ra xa nguồn sát thương
   *   nhịp  — ngừng hành vi `ENEMY_HURT_MS`, đòn sau mới có sức nặng
   */
  private react(fromX: number): void {
    this.hurtUntil = this.scene.time.now + ENEMY_HURT_MS;
    this.poseFrame(this.cfg.hurtFrame);
    const dir = this.x >= fromX ? 1 : -1;
    this.arcade().setVelocityX(dir * ENEMY_HIT_KNOCKBACK);
  }

  get isHurting(): boolean {
    return this.scene.time.now < this.hurtUntil;
  }

  /** Vòng đi. Gọi mỗi frame cũng được — animation đang chạy thì không khởi động lại. */
  protected playWalk(): void {
    this.anims.play(enemyWalkAnimKey(this.cfg.texture), true);
  }

  /**
   * Giữ MỘT khung cố định. Phải dừng animation trước, nếu không vòng đi sẽ ghi
   * đè lại ngay frame kế tiếp và tư thế vừa đặt không bao giờ hiện ra.
   */
  protected poseFrame(frame: number): void {
    this.anims.stop();
    this.setFrame(frame);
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
    this.recoverIfFellOut();
    if (this.isStunned) {
      this.arcade().setVelocityX(0);
      this.poseFrame(this.cfg.idleFrame);
      return;
    }
    // Đang khựng vì trúng đòn thì KHÔNG chạy hành vi: để `think()` chạy là nó
    // gọi setFrame/setVelocity ngay frame sau và xoá sạch phản ứng trúng đòn.
    if (this.isHurting) return;
    this.think(playerX, playerY, now);
  }

  protected abstract think(playerX: number, playerY: number, now: number): void;
}
