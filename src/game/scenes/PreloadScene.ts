import Phaser from 'phaser';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../config';
import { audioUrls, MUSIC, SFX } from '../audioAssets';
import { SHEETS } from '../spriteSheets';
import { pixelStyle } from '../ui/pixelText';


export const MAP_KEYS = ['map0_truong_hoc', 'map1_rung_tap_su'] as const;

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  preload(): void {
    this.drawProgressBar();

    for (const s of SHEETS) {
      this.load.spritesheet(s.key, `assets/sprites/${s.key}.png`, {
        frameWidth: s.frameWidth,
        frameHeight: s.frameHeight,
      });
    }
    // Khai cả hai định dạng; Phaser chọn một cái trình duyệt phát được và
    // CHỈ tải cái đó, nên không tốn băng thông gấp đôi.
    for (const key of [...Object.values(SFX), ...Object.values(MUSIC)]) {
      this.load.audio(key, audioUrls(key));
    }
    this.load.image('tileset', 'assets/tiles/tileset.png');
    this.load.image('bg-far', 'assets/bg/background.png');
    this.load.image('bg-near', 'assets/bg/middleground.png');
    for (const id of MAP_KEYS) this.load.tilemapTiledJSON(id, `assets/maps/${id}.json`);

    // Tải hỏng thì phải nói ra — màn hình đen không nói gì là kiểu lỗi tệ nhất.
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      this.add
        .text(8, LOGICAL_HEIGHT - 20, `Không tải được: ${file.key}`,
          pixelStyle({ color: '#FF8A7A' }))
        .setDepth(9_999);
    });
  }

  create(): void {
    this.scene.start('Hub');
  }

  private drawProgressBar(): void {
    const w = 120;
    const x = (LOGICAL_WIDTH - w) / 2;
    const y = LOGICAL_HEIGHT / 2;
    this.add.rectangle(x, y, w, 4, 0x2a_2e_3a).setOrigin(0, 0.5);
    const fill = this.add.rectangle(x, y, 0, 4, 0xff_d9_8c).setOrigin(0, 0.5);
    this.add
      .text(LOGICAL_WIDTH / 2, y - 14, 'Đang tải…', pixelStyle({ color: '#F2F0E8' }))
      .setOrigin(0.5, 0.5);
    this.load.on(Phaser.Loader.Events.PROGRESS, (p: number) => {
      fill.setDisplaySize(w * p, 4);
    });
  }
}
