import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BASE_BP, GEM_BP } from './capture';

/**
 * B-33 — HAI NGUỒN SỰ THẬT.
 *
 * Tỉ lệ bắt nằm ở hai chỗ: bảng hằng số trong `capture.ts` và `data/monsters.json`.
 * Hôm nay hai bên trùng khớp, nhưng không có gì giữ chúng trùng: ai đó chỉnh
 * file JSON — nơi trông RẤT GIỐNG chỗ để chỉnh cân bằng — rồi tưởng game đã
 * đổi, trong khi luật vẫn chạy bằng con số cũ trong code. Không crash, không
 * test nào đỏ, chỉ là game không làm điều người ta vừa bảo nó làm.
 *
 * File này khoá hai bên lại với nhau. Lệch một con số là đỏ ngay.
 *
 * Đây là bản vá cho RỦI RO LỆCH, không phải bản sửa gốc. Sửa gốc là để
 * `data/monsters.json` làm chủ và truyền số vào `CaptureInput` — đúng tinh
 * thần "dữ liệu tách khỏi code" ở docs/00 §3.3. Việc đó nên làm cùng lúc dựng
 * cây kỹ năng (Khối A), vì lúc ấy mới có đường ống nạp dữ liệu tử tế.
 */

interface MonstersFile {
  readonly rarity: Readonly<Record<string, { readonly baseCaptureBp?: number }>>;
  readonly gems: Readonly<Record<string, { readonly multBp?: number }>>;
}

const data = JSON.parse(readFileSync('data/monsters.json', 'utf8')) as MonstersFile;

describe('capture.ts khớp data/monsters.json', () => {
  it('mọi độ hiếm trong code đều có trong dữ liệu', () => {
    expect(Object.keys(BASE_BP).sort()).toEqual(Object.keys(data.rarity).sort());
  });

  it.each(Object.entries(BASE_BP))('độ hiếm %s: tỉ lệ gốc khớp dữ liệu', (id, bp) => {
    expect(data.rarity[id]?.baseCaptureBp).toBe(bp);
  });

  it('mọi loại ngọc trong code đều có trong dữ liệu', () => {
    expect(Object.keys(GEM_BP).sort()).toEqual(Object.keys(data.gems).sort());
  });

  it.each(Object.entries(GEM_BP))('ngọc %s: hệ số nhân khớp dữ liệu', (id, bp) => {
    expect(data.gems[id]?.multBp).toBe(bp);
  });
});
