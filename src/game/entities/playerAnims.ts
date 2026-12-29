import type Phaser from 'phaser';

/** Chỉ số frame trong `public/assets/sprites/ninja.png` — khớp `tools/pack-ninja-sheet.py`. */
export const PLAYER_FRAMES = {
  idle: { start: 0, end: 3 },
  run: { start: 4, end: 9 },
  jump: { start: 10, end: 13 },
  attack: { start: 14, end: 16 },
  hurt: { start: 17, end: 20 },
  // Frame 19 là tư thế giơ kiếm chắn ngang — dùng lại làm pose đỡ, giữ 1 frame.
  // Bộ sprite gốc không có animation đỡ riêng (xem tools/pack-ninja-sheet.py).
  guard: { start: 19, end: 19 },
} as const;

export type PlayerAnimKey = keyof typeof PLAYER_FRAMES;

export const PLAYER_TEXTURE = 'ninja';

const RATES: Readonly<Record<PlayerAnimKey, number>> = {
  idle: 6,
  run: 12,
  jump: 10,
  attack: 18,
  hurt: 10,
  guard: 1,
};

const LOOPS: ReadonlySet<PlayerAnimKey> = new Set(['idle', 'run']);

/** Đăng ký một lần cho cả game. Gọi lại không tạo trùng. */
export function registerPlayerAnims(anims: Phaser.Animations.AnimationManager): void {
  for (const key of Object.keys(PLAYER_FRAMES) as PlayerAnimKey[]) {
    const id = `player-${key}`;
    if (anims.exists(id)) continue;
    anims.create({
      key: id,
      frames: anims.generateFrameNumbers(PLAYER_TEXTURE, PLAYER_FRAMES[key]),
      frameRate: RATES[key],
      repeat: LOOPS.has(key) ? -1 : 0,
    });
  }
}

export const animKey = (key: PlayerAnimKey): string => `player-${key}`;
