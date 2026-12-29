#!/usr/bin/env python3
"""Thu nhỏ art pixel đã bị phóng nearest-neighbor về đúng độ phân giải gốc.

Chỉ thu nhỏ khi KIỂM CHỨNG được mọi khối NxN là đồng nhất tuyệt đối —
nghĩa là ảnh đúng là bản phóng Nx. File nào không thoả thì bỏ qua, không đụng vào.
Ghi sang thư mục mới "<src>-<native>px", giữ nguyên bản gốc.

Chạy: python3 tools/downscale-art.py <thư-mục> [hệ-số]
"""
import os, sys
from PIL import Image, ImageChops

def is_upscaled(img, n):
    """True nếu mọi khối n×n đồng nhất -> ảnh là bản phóng n× lossless.

    Cách kiểm: thu nhỏ n× rồi phóng lại n×. Nếu trùng khít ảnh gốc thì
    thông tin nằm trọn ở độ phân giải thấp. Dùng ImageChops nên chạy bằng C,
    nhanh hơn duyệt từng pixel bằng Python nhiều lần.
    """
    w, h = img.size
    if w % n or h % n or w < n or h < n:
        return False
    small = img.resize((w // n, h // n), Image.NEAREST)
    back = small.resize((w, h), Image.NEAREST)
    return ImageChops.difference(img, back).getbbox() is None


def main(src, factor=4):
    src = src.rstrip('/')
    dst_root = f'{src}-{factor}x-downscaled'
    done = skipped = 0
    for dp, dn, fn in os.walk(src):
        dn[:] = [d for d in dn if d != '__MACOSX']
        for f in fn:
            if not f.lower().endswith('.png'):
                continue
            sp = os.path.join(dp, f)
            try:
                img = Image.open(sp).convert('RGBA')
            except Exception as e:
                print('  LỖI đọc', sp, e); continue
            if not is_upscaled(img, factor):
                skipped += 1
                continue
            w, h = img.size
            out = img.resize((w // factor, h // factor), Image.NEAREST)
            op = os.path.join(dst_root, os.path.relpath(sp, src))
            os.makedirs(os.path.dirname(op), exist_ok=True)
            out.save(op, optimize=True)
            done += 1
    print(f'Thu nhỏ {factor}× (lossless): {done} file -> {dst_root}')
    print(f'Bỏ qua (không phải bản phóng {factor}×): {skipped} file')
    if done:
        print('Bản gốc giữ nguyên, không file nào bị ghi đè.')

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(1)
    main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 4)
