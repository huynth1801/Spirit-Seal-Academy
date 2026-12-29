import Phaser from 'phaser';
import { buildGameConfig } from './game/config';
import { BootScene } from './game/scenes/BootScene';
import { ForestScene } from './game/scenes/ForestScene';
import { HubScene } from './game/scenes/HubScene';
import { PreloadScene } from './game/scenes/PreloadScene';
import { PIXEL_FONT, PIXEL_FONT_SIZE } from './game/ui/pixelText';

declare global {
  interface Window { __game?: Phaser.Game }
}

/**
 * Chờ font pixel tải xong RỒI mới dựng game.
 *
 * Phaser vẽ chữ bằng canvas 2D rồi giữ lại thành texture. Nếu font chưa sẵn
 * sàng lúc vẽ lần đầu, nó vẽ bằng font dự phòng của trình duyệt và texture mờ
 * đó bị giữ nguyên — font về sau cũng không làm mới lại được.
 *
 * Tải hỏng thì vẫn chạy game (chữ xấu còn hơn màn hình đen), nhưng phải báo.
 */
async function waitForFont(): Promise<void> {
  if (!('fonts' in document)) return;
  try {
    await document.fonts.load(`${PIXEL_FONT_SIZE} "${PIXEL_FONT}"`, 'Thầy Cả ơi');
    await document.fonts.ready;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`Không tải được font ${PIXEL_FONT}, chữ sẽ mờ: ${message}`);
  }
}

void waitForFont().then(() => {
  const game = new Phaser.Game(buildGameConfig([BootScene, PreloadScene, HubScene, ForestScene]));
  window.__game = game;
});
