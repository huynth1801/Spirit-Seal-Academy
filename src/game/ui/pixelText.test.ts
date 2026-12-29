import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CRISP_FONT_SIZES_PX,
  PIXEL_FONT,
  PIXEL_FONT_SIZE,
  PIXEL_FONT_SIZE_PX,
  pixelStyle,
  type CrispFontSizePx,
} from './pixelText';

describe('pixelStyle', () => {
  it('đặt font pixel và cỡ 8px khi không truyền gì', () => {
    expect(pixelStyle()).toEqual({ fontFamily: 'Tiny5', fontSize: '8px' });
  });

  it('giữ nguyên các thuộc tính style khác được truyền vào', () => {
    expect(pixelStyle({ color: '#FFD98C', stroke: '#1A1A22', strokeThickness: 2 })).toEqual({
      color: '#FFD98C',
      stroke: '#1A1A22',
      strokeThickness: 2,
      fontFamily: 'Tiny5',
      fontSize: '8px',
    });
  });

  it('giữ được wordWrap và padding dạng đối tượng lồng nhau', () => {
    const style = pixelStyle({ wordWrap: { width: 120 }, padding: { x: 4, y: 2 } });
    expect(style.wordWrap).toEqual({ width: 120 });
    expect(style.padding).toEqual({ x: 4, y: 2 });
  });

  // Đây là lỗi đã từng xảy ra thật: chỗ gọi tự đặt cỡ chữ lẻ (7px) và chữ mờ.
  // Kiểu Omit<> chỉ chặn được khi truyền THẲNG object literal; truyền qua biến
  // thì TypeScript cho lọt vì so khớp theo cấu trúc. Chặn thật nằm ở thứ tự
  // trải trong pixelStyle — test này canh đúng chỗ đó.
  it('KHÔNG cho chỗ gọi ghi đè cỡ chữ, kể cả khi lách qua biến trung gian', () => {
    const lén = { color: '#FFF', fontSize: '7px', fontFamily: 'Comic Sans' };
    const style = pixelStyle(lén);
    expect(style.fontSize).toBe('8px');
    expect(style.fontFamily).toBe('Tiny5');
    expect(style.color).toBe('#FFF');
  });

  it('không làm thay đổi đối tượng được truyền vào', () => {
    const input = { color: '#FFF' };
    pixelStyle(input);
    expect(input).toEqual({ color: '#FFF' });
  });

  it.each(CRISP_FONT_SIZES_PX)('nhận cỡ nét %ipx', (size) => {
    expect(pixelStyle({}, size).fontSize).toBe(`${String(size)}px`);
  });

  it.each([7, 9, 10, 12, 20, 0, -8, 1.5, Number.NaN])(
    'từ chối cỡ %p vì font sẽ bị khử răng cưa',
    (size) => {
      expect(() => pixelStyle({}, size as CrispFontSizePx)).toThrow(/khử răng cưa/);
    },
  );

  it('báo lỗi có nêu cỡ sai và danh sách cỡ hợp lệ', () => {
    expect(() => pixelStyle({}, 9 as CrispFontSizePx)).toThrow(
      'pixelStyle: cỡ chữ 9px làm font bị khử răng cưa. Chỉ dùng: 8, 16, 24, 32px.',
    );
  });
});

describe('hằng số font', () => {
  it('PIXEL_FONT_SIZE khớp với PIXEL_FONT_SIZE_PX', () => {
    expect(PIXEL_FONT_SIZE).toBe(`${String(PIXEL_FONT_SIZE_PX)}px`);
  });

  it('cỡ mặc định nằm trong danh sách cỡ nét', () => {
    expect(CRISP_FONT_SIZES_PX).toContain(PIXEL_FONT_SIZE_PX);
  });

  it('mọi cỡ nét đều là bội số của 8 — lưới thiết kế của Tiny5', () => {
    for (const size of CRISP_FONT_SIZES_PX) expect(size % 8).toBe(0);
  });

  // Ba thứ phải khớp nhau nếu không chữ lặng lẽ rơi về font mặc định và mờ:
  // hằng số trong mã, khai báo @font-face, và file font có thật trên đĩa.
  it('tên font khớp đúng họ font khai báo @font-face trong index.html', () => {
    const html = readFileSync('index.html', 'utf-8');
    const family = /@font-face\s*\{[^}]*font-family:\s*'([^']+)'/.exec(html)?.[1];
    expect(family).toBe(PIXEL_FONT);
  });

  it('file font trỏ trong @font-face có thật và không rỗng', () => {
    const html = readFileSync('index.html', 'utf-8');
    const src = /@font-face\s*\{[^}]*url\('([^']+)'\)/.exec(html)?.[1];
    expect(src).toBeTruthy();
    const onDisk = `public/${String(src).replace(/^\.\//, '')}`;
    expect(readFileSync(onDisk).byteLength).toBeGreaterThan(1_000);
  });

  it('giấy phép OFL của font được giữ cạnh file font', () => {
    expect(readFileSync('public/assets/fonts/Tiny5-OFL.txt', 'utf-8')).toContain(
      'SIL Open Font License',
    );
  });
});
