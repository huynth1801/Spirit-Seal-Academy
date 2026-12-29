import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { ENEMY_TEXTURES, FRAMES_PER_ENEMY, SHEETS } from '../spriteSheets';
import {
  ENEMY_FRAMES,
  ENEMY_WALK_FPS,
  enemyWalkAnimKey,
  registerEnemyAnims,
} from './enemyAnims';

/** Đọc kích thước PNG từ khối IHDR — 8 byte chữ ký, 8 byte đầu khối, rồi w/h. */
function pngSize(path: string): { width: number; height: number } {
  const buf = readFileSync(path);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function fakeAnims(): {
  manager: Parameters<typeof registerEnemyAnims>[0];
  created: { key: string; frameRate: number; repeat: number }[];
  generateFrameNumbers: ReturnType<typeof vi.fn>;
} {
  const created: { key: string; frameRate: number; repeat: number }[] = [];
  const generateFrameNumbers = vi.fn((texture: string, cfg: { start: number; end: number }) =>
    Array.from({ length: cfg.end - cfg.start + 1 }, (_unused, i) => ({
      key: texture,
      frame: cfg.start + i,
    })),
  );
  const manager = {
    exists: (key: string) => created.some((c) => c.key === key),
    create: (cfg: { key: string; frameRate: number; repeat: number }) => {
      created.push(cfg);
      return cfg;
    },
    generateFrameNumbers,
  } as unknown as Parameters<typeof registerEnemyAnims>[0];
  return { manager, created, generateFrameNumbers };
}

describe('bố cục khung quái', () => {
  it('vòng đi là 4 khung đầu', () => {
    expect(ENEMY_FRAMES.walk).toEqual({ start: 0, end: 3 });
  });

  it('telegraph và trúng đòn nằm NGAY SAU vòng đi, không chồng lên nhau', () => {
    expect(ENEMY_FRAMES.tell).toBe(ENEMY_FRAMES.walk.end + 1);
    expect(ENEMY_FRAMES.hurt).toBe(ENEMY_FRAMES.tell + 1);
  });

  it('dùng hết đúng số khung mà bộ sinh sprite tạo ra, không thừa không thiếu', () => {
    expect(ENEMY_FRAMES.hurt + 1).toBe(FRAMES_PER_ENEMY);
  });
});

describe('enemyWalkAnimKey', () => {
  it('mỗi texture một khoá riêng', () => {
    expect(enemyWalkAnimKey('cuong_thu')).toBe('enemy-cuong_thu-walk');
    expect(enemyWalkAnimKey('lang_am')).not.toBe(enemyWalkAnimKey('cuong_thu'));
  });
});

describe('registerEnemyAnims', () => {
  it('tạo animation đi lặp vô hạn với đúng tốc độ khung', () => {
    const { manager, created } = fakeAnims();
    registerEnemyAnims(manager, 'cuong_thu');
    expect(created).toHaveLength(1);
    expect(created[0]?.key).toBe('enemy-cuong_thu-walk');
    expect(created[0]?.frameRate).toBe(ENEMY_WALK_FPS);
    expect(created[0]?.repeat).toBe(-1);
  });

  it('sinh đúng 4 khung đi từ texture được truyền vào', () => {
    const { manager, generateFrameNumbers } = fakeAnims();
    registerEnemyAnims(manager, 'truc_linh');
    expect(generateFrameNumbers).toHaveBeenCalledWith('truc_linh', ENEMY_FRAMES.walk);
  });

  it('gọi lại không tạo trùng — mỗi quái dựng nhiều con nhưng chỉ cần một animation', () => {
    const { manager, created } = fakeAnims();
    registerEnemyAnims(manager, 'cuong_thu');
    registerEnemyAnims(manager, 'cuong_thu');
    registerEnemyAnims(manager, 'cuong_thu');
    expect(created).toHaveLength(1);
  });

  it('texture khác nhau thì tạo animation riêng', () => {
    const { manager, created } = fakeAnims();
    registerEnemyAnims(manager, 'cuong_thu');
    registerEnemyAnims(manager, 'lang_am');
    expect(created.map((c) => c.key)).toEqual(['enemy-cuong_thu-walk', 'enemy-lang_am-walk']);
  });
});

/**
 * Chốt chặn thật sự: ảnh trên đĩa phải khớp cỡ khung khai báo trong mã.
 *
 * Chạy lại `tools/make-enemy-sprites.py` mà quái đổi kích thước là Phaser cắt
 * sai khung — quái hiện ra méo hoặc cụt, và KHÔNG có lỗi nào được ném ra. Test
 * này biến lỗi câm đó thành lỗi ồn.
 */
describe('spritesheet trên đĩa khớp khai báo trong mã', () => {
  it.each(ENEMY_TEXTURES)('%s: đủ 6 khung, đúng cỡ khung khai báo', (texture) => {
    const spec = SHEETS.find((s) => s.key === texture);
    expect(spec, `thiếu khai báo SHEETS cho ${texture}`).toBeDefined();
    const { width, height } = pngSize(`public/assets/sprites/${texture}.png`);
    expect(height).toBe(spec?.frameHeight);
    expect(width).toBe((spec?.frameWidth ?? 0) * FRAMES_PER_ENEMY);
  });
});
