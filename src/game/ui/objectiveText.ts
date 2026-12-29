import type { BondTierId } from '../../rules/types';
/**
 * `objective_set:<id>` trong `data/dialogue/*.json` lưu ID, không lưu câu chữ —
 * đúng chỗ của nó, vì dữ liệu thoại còn phải đi qua i18n. Bảng dịch sang câu
 * hiển thị nằm ở lớp UI.
 */
const OBJECTIVE_TEXT: Record<string, string> = {
  break_seal_pillars: 'Phá 2 Cột Phong Ấn',
  break_back_seals: 'Phá các Ấn phía sau',
  activate_wind_switches: 'Kích hoạt các Cơ Quan Phong',
  lure_to_conduits: 'Dụ địch vào Dẫn Lôi Trụ',
};

/** ID mục tiêu: snake_case thuần ASCII. Câu hiển thị thì có dấu cách / dấu tiếng Việt. */
const ID_SHAPE = /^[a-z0-9_]+$/;

/** Cảnh báo một lần cho mỗi ID, không spam mỗi frame của vòng lặp game. */
const warned = new Set<string>();

/**
 * Nhận ID mục tiêu HOẶC câu đã viết sẵn, trả về câu để hiện lên HUD.
 * ID lạ thì trả về chính nó: thà thấy ID xấu còn hơn mục tiêu biến mất im lặng.
 */
export function objectiveText(idOrText: string | null): string | null {
  if (idOrText === null) return null;
  if (!ID_SHAPE.test(idOrText)) return idOrText;

  const text = OBJECTIVE_TEXT[idOrText];
  if (text === undefined) {
    if (!warned.has(idOrText)) {
      warned.add(idOrText);
      console.warn(`[hud] chưa có câu hiển thị cho mục tiêu "${idOrText}"`);
    }
    return idOrText;
  }
  return text;
}

/** Chỉ dùng cho test. */
export function resetObjectiveWarnings(): void {
  warned.clear();
}

/**
 * Tên tiếng Việt của bốn mốc Gắn Bó — docs/02 §5. ID nằm ở `rules/types.ts`;
 * chỗ này chỉ lo phần hiển thị, luật không phụ thuộc vào chữ.
 */
export const BOND_TIER_NAMES: Readonly<Record<BondTierId, string>> = {
  canh_giac: 'Cảnh Giác',
  quen_thuoc: 'Quen Thuộc',
  dong_dieu: 'Đồng Điệu',
  huyet_an: 'Huyết Ấn',
};
