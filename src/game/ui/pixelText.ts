import type Phaser from 'phaser';

/** Họ font khai báo bằng @font-face trong index.html. */
export const PIXEL_FONT = 'Tiny5';

/**
 * Các cỡ chữ cho ra ảnh NÉT. Không phải con số tuỳ ý.
 *
 * Tiny5 vẽ trên lưới bội số 8, nên chỉ ở các cỡ này đường nét mới rơi đúng lên
 * biên pixel và bộ dựng chữ cho ra ảnh nhị phân. Đã đo trên chính file font:
 *
 * |  cỡ  | số mức xám | kết quả                                  |
 * |------|-----------|------------------------------------------|
 * |  8px |     2     | nhị phân — nét ở mọi mức zoom            |
 * |  9px |    39     | bị khử răng cưa → phóng lên thành vệt mờ |
 * | 10px |    14     | bị khử răng cưa                          |
 * | 16px |     2     | nhị phân                                 |
 *
 * Canvas phóng lên bằng nearest-neighbour, nên pixel xám của bản khử răng cưa
 * bị nhân thành mảng xám to — đó chính là cái mờ người chơi phàn nàn.
 */
export const CRISP_FONT_SIZES_PX = [8, 16, 24, 32] as const;
export type CrispFontSizePx = (typeof CRISP_FONT_SIZES_PX)[number];

/** Cỡ mặc định của toàn bộ giao diện. */
export const PIXEL_FONT_SIZE_PX: CrispFontSizePx = 8;
export const PIXEL_FONT_SIZE = `${String(PIXEL_FONT_SIZE_PX)}px`;

type Style = Phaser.Types.GameObjects.Text.TextStyle;

/** Mọi thứ trừ hai trường quyết định độ nét — hai trường đó do hàm này giữ. */
export type PixelTextExtra = Omit<Style, 'fontFamily' | 'fontSize'>;

/**
 * Style chữ pixel dùng chung. Luôn dùng hàm này thay vì tự viết `fontSize`:
 * bỏ `fontFamily` thì chữ rơi về font mặc định của trình duyệt và mờ trở lại.
 *
 * `extra` được trải RA TRƯỚC rồi mới ghi đè bằng font và cỡ chuẩn, nên không
 * chỗ gọi nào vô tình đặt lại được cỡ chữ — kể cả khi ép kiểu.
 */
export function pixelStyle(
  extra: PixelTextExtra = {},
  sizePx: CrispFontSizePx = PIXEL_FONT_SIZE_PX,
): Style {
  if (!(CRISP_FONT_SIZES_PX as readonly number[]).includes(sizePx)) {
    throw new Error(
      `pixelStyle: cỡ chữ ${String(sizePx)}px làm font bị khử răng cưa. ` +
        `Chỉ dùng: ${CRISP_FONT_SIZES_PX.join(', ')}px.`,
    );
  }
  return { ...extra, fontFamily: PIXEL_FONT, fontSize: `${String(sizePx)}px` };
}
