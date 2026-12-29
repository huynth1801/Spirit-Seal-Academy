import Phaser from 'phaser';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../config';

interface SheetSpec {
  readonly key: string;
  readonly frameWidth: number;
  readonly frameHeight: number;
}

/** Spritesheet: cỡ frame khớp output của `tools/pack-ninja-sheet.py` + `make-enemy-sprites.py`. */
const SHEETS: readonly SheetSpec[] = [
  { key: 'ninja', frameWidth: 40, frameHeight: 29 },
  { key: 'cuong_thu', frameWidth: 16, frameHeight: 12 },
  { key: 'truc_linh', frameWidth: 10, frameHeight: 15 },
  { key: 'diem_huynh', frameWidth: 8, frameHeight: 8 },
  { key: 'lang_am', frameWidth: 24, frameHeight: 16 },
  { key: 'shuriken', frameWidth: 8, frameHeight: 8 },
  { key: 'seal_pillar', frameWidth: 10, frameHeight: 14 },
  { key: 'cage', frameWidth: 12, frameHeight: 9 },
];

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
    this.load.image('tileset', 'assets/tiles/tileset.png');
    this.load.image('bg-far', 'assets/bg/background.png');
    this.load.image('bg-near', 'assets/bg/middleground.png');
    for (const id of MAP_KEYS) this.load.tilemapTiledJSON(id, `assets/maps/${id}.json`);

    // Tải hỏng thì phải nói ra — màn hình đen không nói gì là kiểu lỗi tệ nhất.
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      this.add
        .text(8, LOGICAL_HEIGHT - 20, `Không tải được: ${file.key}`, {
          fontSize: '8px',
          color: '#FF8A7A',
        })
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
      .text(LOGICAL_WIDTH / 2, y - 14, 'Đang tải…', { fontSize: '8px', color: '#F2F0E8' })
      .setOrigin(0.5, 0.5);
    this.load.on(Phaser.Loader.Events.PROGRESS, (p: number) => {
      fill.setDisplaySize(w * p, 4);
    });
  }
}
