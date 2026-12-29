import type Phaser from 'phaser';

/**
 * Bố cục khung CHUNG cho mọi spritesheet quái — do `tools/make-enemy-sprites.py`
 * sinh ra. Mọi quái dùng chung một bố cục nên mã game chỉ phải nhớ một quy ước,
 * và thêm quái mới không phải sửa chỗ này.
 */
export const ENEMY_FRAMES = {
  /** Vòng đi / lơ lửng. */
  walk: { start: 0, end: 3 },
  /** Tư thế báo đòn — phải ĐỌC được, đây là chỗ dựa của lối đánh (docs/02 §2). */
  tell: 4,
  /** Tư thế trúng đòn: bẹt xuống, giật ngược. */
  hurt: 5,
} as const;

export const ENEMY_WALK_FPS = 7;

export const enemyWalkAnimKey = (texture: string): string => `enemy-${texture}-walk`;

/** Đăng ký một lần cho mỗi texture. Gọi lại không tạo trùng. */
export function registerEnemyAnims(
  anims: Phaser.Animations.AnimationManager,
  texture: string,
): void {
  const key = enemyWalkAnimKey(texture);
  if (anims.exists(key)) return;
  anims.create({
    key,
    frames: anims.generateFrameNumbers(texture, ENEMY_FRAMES.walk),
    frameRate: ENEMY_WALK_FPS,
    repeat: -1,
  });
}
