#!/usr/bin/env python3
"""Dựng spritesheet quái từ asset CC0 có sẵn trong assets/.

Bố cục CỐ ĐỊNH cho mọi quái — 6 khung, để mã game chỉ cần nhớ một quy ước:

    khung 0..3  đi / lơ lửng (lặp)
    khung 4     telegraph (báo đòn)
    khung 5     trúng đòn

Nguồn chính: Ninja Adventure Pack (Pixel-boy & AAA, CC0) — CÙNG hoạ sĩ với
sprite nhân vật, nên cùng cỡ 16px, cùng bảng màu, cùng hướng nhìn chính diện.
Đã thử bộ Sunny Land và 50+ Monsters trước: cả hai đều phải thu nhỏ mạnh từ
37-64px nên chi tiết nát thành cục, và hướng nhìn lệch với nhân vật.

Chạy: python3 tools/make-enemy-sprites.py
"""
from __future__ import annotations

import colorsys
import glob
import os
from PIL import Image

PACK = 'assets/ninja-adventure-pack/art-by-pixelboy-aaa/graphics/monsters'
FIFTY = ('assets/characters/50-monsters-pack-2d/50_monsters_pack_2d_version_1.0_0/'
         '50+ Monsters Pack 2D/Monsters/Normal Colors')
OUT = 'public/assets/sprites'

ALPHA_CUTOFF = 110   # dưới ngưỡng này coi như trong suốt
FRAMES_PER_ENEMY = 6


def load_action(monster: str, action: str) -> list[Image.Image]:
    files = sorted(glob.glob(f'{PACK}/{monster}/{action}/*.png'))
    if not files:
        raise FileNotFoundError(f'Không có khung nào cho {monster}/{action}')
    return [Image.open(f).convert('RGBA') for f in files]


def trim_all(frames: list[Image.Image]) -> list[Image.Image]:
    """Cắt viền rỗng CHUNG cho cả bộ khung.

    Cắt riêng từng khung sẽ làm quái giật nảy lung tung, vì mỗi khung mất một
    lượng viền khác nhau nên gốc toạ độ lệch đi mỗi khung một kiểu.
    """
    boxes = [f.getbbox() for f in frames if f.getbbox() is not None]
    if not boxes:
        raise ValueError('Toàn khung rỗng')
    x0 = min(b[0] for b in boxes)
    y0 = min(b[1] for b in boxes)
    x1 = max(b[2] for b in boxes)
    y1 = max(b[3] for b in boxes)
    return [f.crop((x0, y0, x1, y1)) for f in frames]


def palette_of(img: Image.Image) -> list[tuple[int, int, int]]:
    return sorted({(r, g, b) for r, g, b, a in img.getdata() if a >= ALPHA_CUTOFF})


def downscale(img: Image.Image, target_h: int, palette: list[tuple[int, int, int]]) -> Image.Image:
    """Thu nhỏ về chiều cao mong muốn, GIỮ bảng màu gốc.

    Bước ép bảng màu mới là bước quan trọng: thiếu nó, LANCZOS trộn các màu kề
    nhau thành màu trung gian và con quái ra nhoè, bạc màu. Đã thử và đúng vậy
    — con ong thành một cục nâu không đọc ra hình gì.
    """
    if img.height == target_h:
        return img
    w = max(1, round(img.width * target_h / img.height))
    out = img.resize((w, target_h), Image.LANCZOS)
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a < ALPHA_CUTOFF:
                px[x, y] = (0, 0, 0, 0)
            else:
                px[x, y] = (*min(palette, key=lambda c: (c[0] - r) ** 2 + (c[1] - g) ** 2
                                 + (c[2] - b) ** 2), 255)
    return out


def recolor(img: Image.Image, hue: float, sat_scale: float, val_scale: float) -> Image.Image:
    """Đổi tông màu, giữ nguyên tương phản — dùng cho quái hệ Ám."""
    out = img.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            _h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            nr, ng, nb = colorsys.hsv_to_rgb(hue, min(1.0, s * sat_scale), min(1.0, v * val_scale))
            px[x, y] = (round(nr * 255), round(ng * 255), round(nb * 255), a)
    return out


def squash(img: Image.Image, factor: float, dx: int = 0) -> Image.Image:
    """Nén dọc, giữ ĐÁY đứng yên — quái nhún xuống thì bàn chân không nhấc lên."""
    h = max(1, round(img.height * factor))
    small = img.resize((img.width, h), Image.LANCZOS)
    out = Image.new('RGBA', img.size, (0, 0, 0, 0))
    out.alpha_composite(small, (dx, img.height - h))
    return out


def hurt_pose(base: Image.Image) -> Image.Image:
    """Khung trúng đòn: bẹt xuống và giật ngược.

    Phải đọc được bằng HÌNH DÁNG, không chỉ bằng màu: lúc trúng đòn quái còn bị
    phủ chớp trắng, nên nếu khác biệt chỉ nằm ở màu thì người chơi không thấy gì.
    """
    return squash(base, 0.80, dx=-1)


def pack_sheet(frames: list[Image.Image], name: str) -> None:
    if len(frames) != FRAMES_PER_ENEMY:
        raise ValueError(f'{name}: cần đúng {FRAMES_PER_ENEMY} khung, đang có {len(frames)}')
    w = max(f.width for f in frames)
    h = max(f.height for f in frames)
    sheet = Image.new('RGBA', (w * len(frames), h), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        # canh giữa ngang, canh ĐÁY dọc: quái đứng trên đất, không trôi lơ lửng
        sheet.alpha_composite(f, (i * w + (w - f.width) // 2, h - f.height))
    os.makedirs(OUT, exist_ok=True)
    sheet.save(f'{OUT}/{name}.png')
    print(f'  {name:12s} {len(frames)} khung · mỗi khung {w}x{h}')


def build_from_pack(
    name: str,
    monster: str,
    height: int,
    move_idx: list[int],
    attack_idx: int,
    tint: tuple[float, float, float] | None = None,
    attack_tint: tuple[float, float, float] | None = None,
) -> None:
    move = load_action(monster, 'move')
    attack = load_action(monster, 'attack')
    aligned = trim_all(move + attack)
    move_frames = aligned[:len(move)]
    attack_frames = aligned[len(move):]

    walk = [move_frames[i] for i in move_idx]
    tell = attack_frames[attack_idx]
    if tint is not None:
        walk = [recolor(f, *tint) for f in walk]
        # Khung báo đòn nhiều khi được vẽ tối sẵn để làm tư thế "nén lực". Tô
        # tối thêm lần nữa thì nó thành vệt đen, người chơi không đọc ra telegraph
        # — mà telegraph đọc được chính là chỗ dựa của toàn bộ lối đánh (docs/02 §2).
        tell = recolor(tell, *(attack_tint if attack_tint is not None else tint))
    chosen = [*walk, tell]
    palette = palette_of(chosen[0])
    small = [downscale(f, height, palette) for f in chosen]
    pack_sheet(small[:4] + [small[4], hurt_pose(small[0])], name)


def build() -> None:
    print(f'Dựng spritesheet quái ({FRAMES_PER_ENEMY} khung: 0-3 đi, 4 telegraph, 5 trúng đòn)')
    # Trúc Linh — "bamboo" của pack đúng nghĩa đen là linh hồn cây trúc.
    build_from_pack('truc_linh', 'bamboo', height=16, move_idx=[0, 1, 2, 3], attack_idx=0)
    # Cuồng Thử — gấu mèo bốn chân, khung attack là tư thế chồm tới: đúng "lao thẳng".
    build_from_pack('cuong_thu', 'raccoon', height=14, move_idx=[0, 1, 2, 3], attack_idx=1)
    # Diệm Huỳnh — "spirit" bản đỏ là đốm lửa bay, khớp hệ Hoả và lối bay lơ lửng.
    build_from_pack('diem_huynh', 'spirit', height=13, move_idx=[0, 1, 2, 3], attack_idx=0)
    # Lang Ám — pack không có sói. Đã dựng thử cả cáo #18 của 50+ Monsters
    # (đúng dáng sói hơn) lẫn con này rồi so bằng mắt: cáo phải thu nhỏ từ 64px
    # nên nhoè và lại nhìn nghiêng trong khi mọi quái khác nhìn chính diện.
    # Chọn "squid" tô tím: bóng dáng dứt khoát, có càng vuốt, hợp hệ Ám.
    build_from_pack('lang_am', 'squid', height=22, move_idx=[0, 1, 2, 3], attack_idx=0,
                    tint=(0.74, 0.8, 0.55), attack_tint=(0.74, 0.9, 1.25))


if __name__ == '__main__':
    build()
