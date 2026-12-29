import type Phaser from 'phaser';
import type { GameContent } from '../../data/load';
import { getMonster } from '../../data/load';
import type { Enemy, EnemyConfig } from './Enemy';
import { ENEMY_FRAMES } from './enemyAnims';
import { ChargerEnemy, FlyerEnemy, GuardEnemy } from './enemyTypes';
import { LangAmBoss } from './LangAm';

/**
 * Nơi duy nhất biết "id quái nào dùng lớp hành vi nào, thân vật lý bao nhiêu".
 * Tách khỏi scene vì đây là kiến thức về QUÁI, còn scene lo NHỊP MÀN — hai thứ
 * đổi vì những lý do khác nhau.
 *
 * Số đo thân khớp cỡ frame sinh bởi `tools/make-enemy-sprites.py`.
 */
const BODIES = {
  cuong_thu: { width: 11, height: 12, offsetX: 2, offsetY: 2, gravity: true },
  truc_linh: { width: 11, height: 15, offsetX: 2, offsetY: 1, gravity: true },
  diem_huynh: { width: 8, height: 10, offsetX: 1, offsetY: 2, gravity: false },
  // Càng của Lang Ám xoè rộng 23px nhưng thân chỉ ~16px — lấy thân làm vùng
  // va chạm, không lấy càng, nếu không người chơi ăn đòn từ khoảng không.
  lang_am: { width: 16, height: 18, offsetX: 3, offsetY: 4, gravity: true },
} as const satisfies Record<
  string,
  { width: number; height: number; offsetX: number; offsetY: number; gravity: boolean }
>;

export type KnownMonsterId = keyof typeof BODIES;

/** Quái có sprite trong Giai đoạn 1. Id lạ -> scene bỏ qua thay vì nổ. */
export const isKnownMonster = (id: string): id is KnownMonsterId => id in BODIES;

export function enemyConfigFor(content: GameContent, id: KnownMonsterId): EnemyConfig {
  const b = BODIES[id];
  return {
    monster: getMonster(content, id),
    texture: id,
    idleFrame: ENEMY_FRAMES.walk.start,
    tellFrame: ENEMY_FRAMES.tell,
    hurtFrame: ENEMY_FRAMES.hurt,
    body: { width: b.width, height: b.height, offsetX: b.offsetX, offsetY: b.offsetY },
    allowGravity: b.gravity,
  };
}

/** Dựng quái thường. Boss dựng riêng bằng `createBoss` vì nó có nhịp riêng. */
export function createEnemy(
  scene: Phaser.Scene,
  id: KnownMonsterId,
  x: number,
  y: number,
  content: GameContent,
): Enemy {
  const cfg = enemyConfigFor(content, id);
  switch (id) {
    case 'truc_linh':
      return new GuardEnemy(scene, x, y, cfg);
    case 'diem_huynh':
      return new FlyerEnemy(scene, x, y, cfg);
    case 'lang_am':
      return new LangAmBoss(scene, x, y, cfg);
    case 'cuong_thu':
      return new ChargerEnemy(scene, x, y, cfg);
    default: {
      const _exhaustive: never = id;
      throw new Error(`Chưa xử lý quái "${String(_exhaustive)}"`);
    }
  }
}

export function createBoss(
  scene: Phaser.Scene,
  x: number,
  y: number,
  content: GameContent,
): LangAmBoss {
  return new LangAmBoss(scene, x, y, enemyConfigFor(content, 'lang_am'));
}
