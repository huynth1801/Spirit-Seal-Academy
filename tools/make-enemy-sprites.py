#!/usr/bin/env python3
"""Vẽ sprite quái Màn 1 từ pixel-art dạng chữ.

Vì sao vẽ bằng script: bộ asset CC0 thu thập được không có sprite quái side-view nào
khớp tỉ lệ người chơi (15px) — 50-monsters là ảnh tĩnh ~50px tông pastel, samurai là
top-down, phần còn lại là HD vector. Sprite ở đây đơn giản nhưng ĐÚNG tỉ lệ và ĐÚNG
bảng màu rừng thu, và sửa được bằng cách sửa text nên review được trong code review.

Chạy: python3 tools/make-enemy-sprites.py public/assets/sprites
"""
from __future__ import annotations
import os, sys
from PIL import Image

PALETTE = {
    '.': (0, 0, 0, 0),
    'o': (26, 20, 24, 255),      # viền
    '#': (122, 72, 48, 255),     # thân nâu
    '%': (156, 102, 64, 255),    # thân nâu sáng
    'e': (255, 92, 70, 255),     # mắt đỏ
    't': (240, 226, 196, 255),   # răng / vuốt
    'g': (96, 150, 86, 255),     # thân trúc
    'G': (138, 196, 112, 255),   # trúc sáng
    's': (170, 158, 140, 255),   # đá cột ấn
    'y': (255, 214, 92, 255),    # lửa đom đóm
    'Y': (255, 246, 190, 255),   # lõi sáng
    'd': (54, 46, 66, 255),      # thân tối (Lang Ám)
    'D': (84, 72, 100, 255),     # thân tối sáng
    'r': (226, 74, 58, 255),     # ánh đỏ Ám Khí
}

CUONG_THU_IDLE = [
    "................",
    "................",
    "......oooo......",
    "....oo%%%%oo....",
    "...o%%%%%%%%o...",
    "..o%%e%%%%e%%o..",
    "..o%%%%%%%%%%o.o",
    "..o%t%%%%%%t%oo.",
    "...o%%%%%%%%o...",
    "....o%o..o%o....",
    "....oo....oo....",
    "................",
]
CUONG_THU_RUN = [
    "................",
    "................",
    ".......oooo.....",
    ".....oo%%%%oo...",
    "....o%%%%%%%%o..",
    "...o%%e%%%%e%%o.",
    "...o%%%%%%%%%%oo",
    "...o%t%%%%%%t%o.",
    "....o%%%%%%%%o..",
    "...o%o......o%o.",
    "...oo........oo.",
    "................",
]
# Telegraph "rùng mình": thân co lại, mắt sáng hơn — người chơi phải đọc được trong 0.25s.
CUONG_THU_TELL = [
    "................",
    "................",
    "......oooo......",
    "....oo####oo....",
    "...o##eeee##o...",
    "..o##eeeeee##o..",
    "..o############o",
    "..o#t######t#oo.",
    "...o########o...",
    "....o#o..o#o....",
    "....oo....oo....",
    "................",
]

TRUC_LINH_IDLE = [
    "..oooooo..",
    ".oGGGGGGo.",
    ".oGggggGo.",
    ".oGgeegGo.",
    ".oGggggGo.",
    ".oGGGGGGo.",
    ".oGggggGo.",
    ".oGggggGo.",
    ".oGGGGGGo.",
    ".oGggggGo.",
    ".oGggggGo.",
    ".oGGGGGGo.",
    "..o.gg.o..",
    "..o.gg.o..",
    "...oooo...",
]
# Telegraph "cúi người": thấp xuống, dựng khiên trúc trước mặt.
TRUC_LINH_GUARD = [
    "..........",
    "..oooooo..",
    ".oGGGGGGo.",
    ".oGgeegGoG",
    ".oGggggGoG",
    ".oGGGGGGoG",
    ".oGggggGoG",
    ".oGggggGoG",
    ".oGGGGGGoG",
    ".oGggggGoG",
    ".oGGGGGGo.",
    "..o.gg.o..",
    "..o.gg.o..",
    "...oooo...",
    "..........",
]

DIEM_HUYNH_A = [
    "..o..o..",
    ".oYooYo.",
    "o.oyyo.o",
    "..oyyo..",
    ".oyYYyo.",
    ".oyyyyo.",
    "..oyyo..",
    "...oo...",
]
DIEM_HUYNH_B = [
    "........",
    "oo....oo",
    ".oooooo.",
    "..oyyo..",
    ".oyYYyo.",
    ".oyyyyo.",
    "..oyyo..",
    "...oo...",
]

LANG_AM_IDLE = [
    "........................",
    "......oo..........oo....",
    ".....odo..........odo...",
    "....oddo.oooooooo.oddo..",
    "....oddooDDDDDDDDoodo...",
    "...oddDDDDDDDDDDDDDdo...",
    "..oddDDreDDDDDDerDDddo..",
    "..odDDDDDDDDDDDDDDDDdo..",
    "..odDtDDDDDDDDDDDDtDdo..",
    "..odDDDDDDDDDDDDDDDDdo..",
    "...oddDDDDDDDDDDDDddo...",
    "....oodDDDDDDDDDDdoo....",
    "......odo......odo......",
    "......odo......odo......",
    ".......oo........oo.....",
    "........................",
]
# Khung "hụt nhịp" sau nhát thứ ba: gục xuống, ánh đỏ tắt -> đây là cửa sổ phản công.
LANG_AM_OPENING = [
    "........................",
    "........................",
    "........................",
    "......oo..........oo....",
    ".....odo.oooooooo.odo...",
    "....oddooddddddddoodo...",
    "...odddddddddddddddo....",
    "..oddddddddddddddddddo..",
    "..oddtdddddddddddtdddo..",
    "..oddddddddddddddddddo..",
    "...oddddddddddddddddo...",
    "....ooddddddddddddoo....",
    "......odo......odo......",
    "......odo......odo......",
    ".......oo........oo.....",
    "........................",
]

SHURIKEN_A = [
    "..o...o.",
    ".oto.oto",
    "..otoot.",
    "ootooooo",
    ".otooto.",
    "oto.oto.",
    "..o...o.",
    "........",
]
SHURIKEN_B = [
    "...oo...",
    "..otto..",
    "o.ottoo.o"[:8],
    "oottttoo",
    "oottttoo",
    "o.otto.o",
    "..otto..",
    "...oo...",
]

# Cột Phong Ấn: 3 trạng thái theo số nhát đã ăn (nguyên vẹn / nứt / sắp vỡ).
_PILLAR_BASE = [
    "..oooooo..",
    ".ossssso..",
    ".os%rr%so.",
    ".os%rr%so.",
    ".ossssso..",
    ".os%rr%so.",
    ".os%rr%so.",
    ".ossssso..",
    ".os%rr%so.",
    ".os%rr%so.",
    ".ossssso..",
    "..oooooo..",
    "..osssso..",
    "..oooooo..",
]
def _crack(rows: list[str], marks: list[tuple[int, int]]) -> list[str]:
    grid = [list(r) for r in rows]
    for y, x in marks:
        grid[y][x] = 'o'
    return [''.join(r) for r in grid]

PILLAR_FRAMES = [
    _PILLAR_BASE,
    _crack(_PILLAR_BASE, [(3, 4), (4, 5), (5, 4)]),
    _crack(_PILLAR_BASE, [(2, 5), (3, 4), (4, 5), (5, 4), (6, 5), (7, 4), (8, 5)]),
]

# Lồng giam Hỏa Lang — cạnh cột ấn thứ hai, mở ra khi hạ Lang Ám.
CAGE_SHUT = [
    "oooooooooooo",
    "o#o#o#o#o#o#",
    "o#o#o#o#o#o#",
    "o#o#o#o#o#o#",
    "oooooooooooo",
    "o#o#o#o#o#o#",
    "o#o#o#o#o#o#",
    "o#o#o#o#o#o#",
    "oooooooooooo",
]
CAGE_OPEN = [
    "oooooooooooo",
    "o..........o",
    "o..........o",
    "o..........o",
    "o..........o",
    "o..........o",
    "o..........o",
    "o..........o",
    "oooooooooooo",
]

SPRITES: dict[str, list[list[str]]] = {
    'cuong_thu': [CUONG_THU_IDLE, CUONG_THU_RUN, CUONG_THU_TELL],
    'truc_linh': [TRUC_LINH_IDLE, TRUC_LINH_GUARD],
    'diem_huynh': [DIEM_HUYNH_A, DIEM_HUYNH_B],
    'lang_am': [LANG_AM_IDLE, LANG_AM_OPENING],
    'shuriken': [SHURIKEN_A, SHURIKEN_B],
    'seal_pillar': PILLAR_FRAMES,
    'cage': [CAGE_SHUT, CAGE_OPEN],
}


def render(frames: list[list[str]]) -> Image.Image:
    w = max(len(r) for f in frames for r in f)
    h = max(len(f) for f in frames)
    sheet = Image.new('RGBA', (w * len(frames), h), (0, 0, 0, 0))
    for i, frame in enumerate(frames):
        for y, row in enumerate(frame):
            for x, ch in enumerate(row):
                colour = PALETTE.get(ch)
                if colour is None:
                    raise SystemExit(f'Ký tự lạ "{ch}" trong sprite (hàng {y}, cột {x})')
                if colour[3]:
                    sheet.putpixel((i * w + x, y), colour)
    return sheet


def main() -> int:
    out_dir = sys.argv[1] if len(sys.argv) > 1 else 'public/assets/sprites'
    os.makedirs(out_dir, exist_ok=True)
    for name, frames in SPRITES.items():
        widths = {len(r) for f in frames for r in f}
        heights = {len(f) for f in frames}
        if len(widths) != 1 or len(heights) != 1:
            raise SystemExit(f'{name}: các frame phải cùng cỡ, đang có rộng={widths} cao={heights}')
        sheet = render(frames)
        path = os.path.join(out_dir, f'{name}.png')
        sheet.save(path)
        fw = sheet.width // len(frames)
        print(f'{path}: {sheet.width}x{sheet.height}, {len(frames)} frame {fw}x{sheet.height}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
