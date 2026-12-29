import Phaser from 'phaser';
import { loadContent } from '../../data/load';
import { LOGICAL_WIDTH } from '../config';
import { pixelStyle } from '../ui/pixelText';

/** Validate nội dung TRƯỚC khi tải asset — sai dữ liệu thì nói thẳng, đừng vào game rồi mới sập. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#0d0f14');
    try {
      loadContent();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      this.add
        .text(8, 8, `Nội dung game lỗi:\n${message}`, pixelStyle({
          color: '#FF8A7A',
          wordWrap: { width: LOGICAL_WIDTH - 16 },
          lineSpacing: 2,
        }))
        .setDepth(9_999);
      return;
    }
    this.scene.start('Preload');
  }
}
