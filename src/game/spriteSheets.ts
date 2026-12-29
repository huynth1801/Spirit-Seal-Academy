/**
 * Cỡ khung của từng spritesheet. Là DỮ LIỆU thuần, cố ý không import Phaser:
 * nhờ vậy test chạy được ở môi trường node và đối chiếu thẳng với ảnh trên đĩa.
 *
 * Phải khớp output của `tools/pack-ninja-sheet.py` và `tools/make-enemy-sprites.py`.
 */
export interface SheetSpec {
  readonly key: string;
  readonly frameWidth: number;
  readonly frameHeight: number;
}

/** Số khung mỗi quái — xem bố cục ở `entities/enemyAnims.ts`. */
export const FRAMES_PER_ENEMY = 6;

export const ENEMY_TEXTURES = ['cuong_thu', 'truc_linh', 'diem_huynh', 'lang_am'] as const;

export const SHEETS: readonly SheetSpec[] = [
  { key: 'ninja', frameWidth: 40, frameHeight: 29 },
  { key: 'cuong_thu', frameWidth: 15, frameHeight: 14 },
  { key: 'truc_linh', frameWidth: 16, frameHeight: 16 },
  { key: 'diem_huynh', frameWidth: 11, frameHeight: 13 },
  { key: 'lang_am', frameWidth: 23, frameHeight: 22 },
  { key: 'shuriken', frameWidth: 8, frameHeight: 8 },
  { key: 'seal_pillar', frameWidth: 10, frameHeight: 14 },
  { key: 'cage', frameWidth: 12, frameHeight: 9 },
];
