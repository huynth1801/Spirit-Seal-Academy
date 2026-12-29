import Phaser from 'phaser';
import { ONEWAY_GIDS, SOLID_GIDS } from '../constants';

export interface BuiltLevel {
  readonly map: Phaser.Tilemaps.Tilemap;
  readonly main: Phaser.Tilemaps.TilemapLayer;
  readonly collisions: Phaser.Tilemaps.TilemapLayer;
  readonly widthPx: number;
  readonly heightPx: number;
}

/**
 * Dựng tilemap + va chạm.
 *
 * Bục gỗ là MỘT CHIỀU: chỉ chặn từ trên xuống. Nhờ vậy người chơi nhảy xuyên lên được
 * và tụt xuống được bằng Xuống+Nhảy, đúng như docs/02 §1 mô tả.
 */
function cpuLayer(
  map: Phaser.Tilemaps.Tilemap,
  name: string,
  tileset: Phaser.Tilemaps.Tileset,
  mapKey: string,
): Phaser.Tilemaps.TilemapLayer {
  const layer = map.createLayer(name, tileset, 0, 0, false);
  /*
   * Hai lớp phòng thủ mà KIỂU KHAI của Phaser không phản ánh:
   *  - createLayer trả null khi map thiếu tầng tên đó (kiểu nói là không bao giờ);
   *  - Phaser 4 có TilemapGPULayer, không có API va chạm.
   * Thà ném sớm với tên tầng còn hơn mất va chạm âm thầm giữa màn chơi.
   */
  /* eslint-disable @typescript-eslint/no-unnecessary-condition */
  if (layer === null) throw new Error(`Map "${mapKey}": thiếu tầng "${name}"`);
  if (!(layer instanceof Phaser.Tilemaps.TilemapLayer)) {
    throw new Error(`Map "${mapKey}": tầng "${name}" dựng ra layer GPU, không dùng va chạm được`);
  }
  /* eslint-enable @typescript-eslint/no-unnecessary-condition */
  return layer;
}

export function buildTilemap(scene: Phaser.Scene, mapKey: string): BuiltLevel {
  const map = scene.make.tilemap({ key: mapKey });
  const tileset = map.addTilesetImage('sunnyland', 'tileset');
  if (tileset === null) {
    throw new Error(`Map "${mapKey}": không gắn được tileset "sunnyland" vào ảnh "tileset"`);
  }

  // Tham số thứ 5 `gpu=false`: TilemapGPULayer của Phaser 4 KHÔNG có API va chạm
  // (setCollision/forEachTile), nên tầng va chạm bắt buộc phải là layer CPU.
  const main = cpuLayer(map, 'Main', tileset, mapKey);
  const collisions = cpuLayer(map, 'Collisions', tileset, mapKey);

  main.setDepth(10);
  collisions.setDepth(20);
  collisions.setCollision([...SOLID_GIDS], true);
  collisions.setCollision([...ONEWAY_GIDS], true);

  const oneWay = new Set<number>(ONEWAY_GIDS);
  collisions.forEachTile((tile) => {
    if (!oneWay.has(tile.index)) return;
    // (trái, phải, trên, dưới) — chỉ chặn mặt TRÊN.
    tile.setCollision(false, false, true, false);
  });

  return {
    map,
    main,
    collisions,
    widthPx: map.widthInPixels,
    heightPx: map.heightInPixels,
  };
}

/** Hai lớp nền cuộn chậm hơn nhân vật để có chiều sâu. */
export function buildParallax(scene: Phaser.Scene, widthPx: number, heightPx: number): void {
  scene.add
    .tileSprite(0, 0, widthPx, heightPx, 'bg-far')
    .setOrigin(0, 0)
    .setScrollFactor(0.15)
    .setDepth(0);
  scene.add
    .tileSprite(0, 0, widthPx, heightPx, 'bg-near')
    .setOrigin(0, 0)
    .setScrollFactor(0.4)
    .setDepth(1);
}
