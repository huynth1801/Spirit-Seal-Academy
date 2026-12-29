import Phaser from 'phaser';
import { HIT_FEEDBACK, JUICE, type JuiceWeight } from './constants';
import { pixelStyle } from './ui/pixelText';

/**
 * Phản hồi cú đánh: khựng hình, rung màn, số sát thương bay lên.
 * Không có mấy thứ này thì đòn đánh "trúng" nhưng không "đã" — docs/02 §3.
 */
export class Juice {
  private hitstopUntil = 0;

  constructor(private readonly scene: Phaser.Scene) {}

  /**
   * Khựng toàn bộ thời gian game. Dùng timeScale chứ không pause: pause làm
   * tween/animation mất trạng thái, còn timeScale=0 thì chỉ đứng hình rồi chạy tiếp.
   */
  hitstop(weight: JuiceWeight): void {
    const ms = JUICE.hitstopMs[weight];
    const now = this.scene.time.now;
    // Trúng liên tiếp không cộng dồn thành đơ — chỉ kéo dài tới mốc xa nhất.
    if (now + ms <= this.hitstopUntil) return;
    this.hitstopUntil = now + ms;

    this.scene.physics.world.timeScale = 6;
    this.scene.time.timeScale = 0.2;
    this.scene.time.delayedCall(
      ms * 0.2,
      () => {
        if (this.scene.time.now < this.hitstopUntil - 1) return;
        this.reset();
      },
      undefined,
      this,
    );
  }

  shake(weight: JuiceWeight): void {
    this.scene.cameras.main.shake(JUICE.shakeMs[weight], JUICE.shake[weight]);
  }

  /** Khựng + rung cùng lúc — dùng cho mọi cú đánh trúng. */
  impact(weight: JuiceWeight): void {
    this.hitstop(weight);
    this.shake(weight);
  }

  /** Số sát thương nổi lên rồi mờ dần. Màu đỏ nhạt cho đòn thường, vàng cho chí mạng. */
  damageNumber(x: number, y: number, amount: number, critical = false): void {
    const label = this.scene.add
      .text(x, y, String(amount), pixelStyle({
        color: critical ? '#FFD75B' : '#FF8A7A',
        stroke: '#1A1A22',
        strokeThickness: 2,
      }))
      .setOrigin(0.5, 1)
      .setDepth(1_000);

    this.scene.tweens.add({
      targets: label,
      y: y - JUICE.damageTextRiseY,
      alpha: 0,
      duration: JUICE.damageTextMs,
      ease: 'Quad.easeOut',
      onComplete: () => { label.destroy(); },
    });
  }

  /** Chữ nổi lên rồi mờ dần — dùng cho "PHẢN!", "CHÍ MẠNG!"... */
  popup(x: number, y: number, text: string, color: string): void {
    const label = this.scene.add
      .text(x, y, text, pixelStyle({ color, stroke: '#1A1A22', strokeThickness: 3 }))
      .setOrigin(0.5, 1)
      .setDepth(1_001);

    this.scene.tweens.add({
      targets: label,
      y: y - JUICE.damageTextRiseY - 4,
      alpha: 0,
      duration: JUICE.damageTextMs + 180,
      ease: 'Quad.easeOut',
      onComplete: () => { label.destroy(); },
    });
  }

  /** Nhấp nháy trắng khi nhận đòn — đọc được ngay cả khi màn hình đang rối. */
  /**
   * Chớp trắng khi trúng đòn.
   *
   * 70ms chứ không phải 120ms: dáng co rúm của quái kéo 170ms, mà trong lúc
   * chớp thì quái là một mảng trắng đặc không đọc ra hình gì. Để 120ms thì
   * dáng chỉ lộ ra 50ms cuối — người chơi thấy quái SÁNG LÊN chứ không thấy
   * nó ĐAU. Ràng buộc giữa hai con số được test ở `hitFeedback.test.ts`.
   */
  flash(target: Phaser.GameObjects.Sprite, durationMs = HIT_FEEDBACK.flashMs): void {
    // Phaser 4 bỏ setTintFill(color): đổi màu rồi đổi chế độ tô sang FILL.
    target.setTint(0xff_ff_ff).setTintMode(Phaser.TintModes.FILL);
    this.scene.time.delayedCall(durationMs, () => {
      if (!target.active) return;
      target.setTintMode(Phaser.TintModes.MULTIPLY);
      target.clearTint();
    });
  }

  /**
   * Trả mọi thứ về bình thường — gọi khi đổi scene, nếu không timeScale kẹt lại.
   *
   * Lúc SHUTDOWN thì `physics.world` / `time` đã bị gỡ, nên phải kiểm tra trước khi gán:
   * ném lỗi ở đây sẽ làm hỏng luôn việc chuyển scene (lỗi thật đã gặp khi đi từ Hub sang Rừng).
   */
  reset(): void {
    this.hitstopUntil = 0;
    // Kiểu của Phaser khai hai thứ này không bao giờ null, nhưng lúc SHUTDOWN thì
    // CÓ null thật (đã dựng lại được lỗi: đi Hub -> Rừng là ném "Cannot set
    // properties of null"). Tin thực tế chạy, không tin khai báo kiểu.
    /* eslint-disable @typescript-eslint/no-unnecessary-condition */
    const world: Phaser.Physics.Arcade.World | null | undefined = this.scene.physics?.world;
    if (world != null) world.timeScale = 1;
    if (this.scene.time != null) this.scene.time.timeScale = 1;
    /* eslint-enable @typescript-eslint/no-unnecessary-condition */
  }
}
