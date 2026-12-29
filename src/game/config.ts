import Phaser from 'phaser';

/** Canvas logic — KHÔNG đổi theo kích thước màn hình. Phóng cả framebuffer bằng bội số nguyên. */
export const LOGICAL_WIDTH = 480;
export const LOGICAL_HEIGHT = 270;
export const TILE_SIZE = 16;
export const GRAVITY_Y = 900;

export function buildGameConfig(
  scenes: Phaser.Types.Scenes.SceneType[],
): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent: 'game',
    width: LOGICAL_WIDTH,
    height: LOGICAL_HEIGHT,
    backgroundColor: '#0d0f14',
    pixelArt: true,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      zoom: Phaser.Scale.MAX_ZOOM,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: GRAVITY_Y },
        // Bằng cỡ tile: chặn nhân vật rơi nhanh xuyên qua sàn 16px.
        tileBias: TILE_SIZE,
        debug: false,
      },
    },
    scene: scenes,
  };
}
