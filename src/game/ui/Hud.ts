import type Phaser from 'phaser';
import { PLAYER } from '../constants';
import { LOGICAL_WIDTH } from '../config';
import { objectiveText } from './objectiveText';
import { pixelStyle } from './pixelText';

const BAR_WIDTH = 72;
const BAR_HEIGHT = 5;

/** Thanh máu, mục tiêu hiện tại, tiến độ Nén Ấn. Luôn dính màn hình. */
export class Hud {
  private readonly hpFill: Phaser.GameObjects.Rectangle;
  private readonly objectiveText: Phaser.GameObjects.Text;
  private readonly toastText: Phaser.GameObjects.Text;
  private readonly chargeFill: Phaser.GameObjects.Rectangle;
  private readonly chargeBg: Phaser.GameObjects.Rectangle;
  private readonly bossBg: Phaser.GameObjects.Rectangle;
  private readonly bossFill: Phaser.GameObjects.Rectangle;
  private readonly bossHint: Phaser.GameObjects.Text;

  constructor(private readonly scene: Phaser.Scene) {
    const d = 1_500;
    scene.add
      .rectangle(6, 6, BAR_WIDTH, BAR_HEIGHT, 0x2a_1e_22)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(d);
    this.hpFill = scene.add
      .rectangle(6, 6, BAR_WIDTH, BAR_HEIGHT, 0xe8_5c_4a)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(d + 1);

    this.chargeBg = scene.add
      .rectangle(6, 13, BAR_WIDTH, 3, 0x22_2a_30)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(d)
      .setVisible(false);
    this.chargeFill = scene.add
      .rectangle(6, 13, 0, 3, 0x7a_c8_ff)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(d + 1)
      .setVisible(false);

    this.objectiveText = scene.add
      .text(LOGICAL_WIDTH - 6, 6, '', pixelStyle({ color: '#FFD98C' }))
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(d);

    this.toastText = scene.add
      .text(LOGICAL_WIDTH / 2, 26, '', pixelStyle({
        color: '#F2F0E8',
        backgroundColor: '#14161FCC',
        padding: { x: 4, y: 2 },
      }))
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(d)
      .setVisible(false);

    this.bossBg = scene.add
      .rectangle(LOGICAL_WIDTH / 2, 20, 160, 5, 0x2a_1e_22)
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(d)
      .setVisible(false);
    this.bossFill = scene.add
      .rectangle(LOGICAL_WIDTH / 2 - 80, 20, 160, 5, 0x9b_6b_ff)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(d + 1)
      .setVisible(false);
    this.bossHint = scene.add
      .text(LOGICAL_WIDTH / 2, 27, '', pixelStyle({ color: '#FFD75B' }))
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(d + 1)
      .setVisible(false);
  }

  setHp(hp: number): void {
    const ratio = Math.max(0, Math.min(1, hp / PLAYER.maxHp));
    this.hpFill.setDisplaySize(BAR_WIDTH * ratio, BAR_HEIGHT);
  }

  /**
   * Nhận ID mục tiêu (từ dữ liệu thoại) HOẶC câu đã viết sẵn. Bảng dịch chỉ đổi
   * những ID nó biết, nên truyền thẳng câu tiếng Việt vào đây vẫn đúng.
   */
  setObjective(idOrText: string | null): void {
    const text = objectiveText(idOrText);
    this.objectiveText.setText(text ?? '');
  }

  /** `null` = không tích. 0..1 = tiến độ Nén Ấn. */
  setCharge(progress: number | null): void {
    const show = progress !== null;
    this.chargeBg.setVisible(show);
    this.chargeFill.setVisible(show);
    if (progress !== null) {
      this.chargeFill.setDisplaySize(BAR_WIDTH * progress, 3);
      // Đỏ khi sắp quá tay -> tự choáng. Cảnh báo phải thấy được TRƯỚC khi hỏng.
      this.chargeFill.setFillStyle(progress >= 0.92 ? 0xff_6b_3d : 0x7a_c8_ff);
    }
  }

  /** Thanh máu boss có đang hiện không — dùng cho kiểm thử e2e. */
  get bossVisible(): boolean {
    return this.bossBg.visible;
  }

  setBoss(name: string | null, hpRatio = 1, opening = false): void {
    const show = name !== null;
    this.bossBg.setVisible(show);
    this.bossFill.setVisible(show);
    this.bossHint.setVisible(show && opening);
    if (!show) return;
    this.bossFill.setDisplaySize(160 * Math.max(0, Math.min(1, hpRatio)), 5);
    this.bossHint.setText(opening ? 'HỞ SƯỜN — ĐÁNH!' : '');
  }

  /** Thông báo ngắn ở giữa màn, tự tắt. */
  toast(message: string, durationMs = 1_800): void {
    this.toastText.setText(message).setVisible(true).setAlpha(1);
    this.scene.tweens.killTweensOf(this.toastText);
    this.scene.tweens.add({
      targets: this.toastText,
      alpha: 0,
      delay: durationMs,
      duration: 260,
      onComplete: () => this.toastText.setVisible(false),
    });
  }
}
