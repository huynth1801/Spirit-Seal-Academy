#!/usr/bin/env python3
"""Gộp 27 frame rời của ninja-animated thành 1 strip ngang cho Phaser.load.spritesheet.

Tất cả frame cùng cỡ 40x29 nên strip ngang là đủ — không cần atlas JSON.
Thứ tự frame được in ra để dán vào src/game/entities/playerFrames.ts.
Chạy: python3 tools/pack-ninja-sheet.py <thư-mục-nguồn> <file-png-đích>
"""
import sys, os, glob
from PIL import Image

ORDER = (
    [f'idle_{i}' for i in range(4)]
    + [f'run_{i}' for i in range(6)]
    + [f'jump_{i}' for i in range(4)]
    + [f'attack_{i}' for i in range(3)]
    + [f'x_{i}' for i in range(4)]
    + [f'swim_{i}' for i in range(6)]
)

def main() -> int:
    if len(sys.argv) != 3:
        print(__doc__); return 2
    src, dst = sys.argv[1], sys.argv[2]
    frames = []
    for name in ORDER:
        p = os.path.join(src, f'{name}.png')
        if not os.path.isfile(p):
            print(f'THIẾU: {p}'); return 1
        frames.append((name, Image.open(p).convert('RGBA')))

    sizes = {im.size for _, im in frames}
    if len(sizes) != 1:
        print(f'Frame không cùng cỡ: {sizes}'); return 1
    w, h = sizes.pop()

    sheet = Image.new('RGBA', (w * len(frames), h), (0, 0, 0, 0))
    for i, (_, im) in enumerate(frames):
        sheet.paste(im, (i * w, 0))
    os.makedirs(os.path.dirname(dst) or '.', exist_ok=True)
    sheet.save(dst)

    print(f'{dst}: {sheet.size[0]}x{sheet.size[1]}, {len(frames)} frame {w}x{h}')
    print('Chỉ số frame:')
    for i, (name, _) in enumerate(frames):
        print(f'  {i:2d} {name}')
    return 0

if __name__ == '__main__':
    sys.exit(main())
