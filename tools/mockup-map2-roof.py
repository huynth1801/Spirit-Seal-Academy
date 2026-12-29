"""Dựng ảnh mô phỏng map mái nhà ở ĐÚNG độ phân giải logic của game (480x270).
Mục đích: xem thử 3 bộ asset có ăn nhau về màu và tỉ lệ không, TRƯỚC khi code."""
import sys
from PIL import Image

ROOT, OUT = sys.argv[1], sys.argv[2]
W, H = 480, 270


def key_out(im, bg):
    """Bỏ nền đặc thành trong suốt. Các bộ này lưu nền là màu đặc, không alpha."""
    im = im.convert('RGBA')
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            if px[x, y][:3] == bg:
                px[x, y] = (0, 0, 0, 0)
    return im


def tint(im, rgb, a):
    """Phủ màu để đẩy lớp ra xa — mô phỏng sương mù theo chiều sâu."""
    im = im.convert('RGBA')
    lay = Image.new('RGBA', im.size, rgb + (a,))
    lay.putalpha(Image.eval(im.getchannel('A'), lambda v: v * a // 255))
    return Image.alpha_composite(im, lay)


canvas = Image.new('RGBA', (W, H), (36, 40, 66, 255))

# ── Lớp 0: trời chuyển sắc hoàng hôn ──────────────────────────────────────
for y in range(H):
    t = y / H
    canvas.paste((int(42 + 90 * t), int(46 + 48 * t), int(78 + 42 * t), 255),
                 (0, y, W, y + 1))

# ── Lớp 1: núi sương mù (CC-BY, Crisisworks) ──────────────────────────────
mt = Image.open(f'{ROOT}/assets/environment/asian-mountain-forest-bg/'
                'sprite_northWindShrineBG.png').convert('RGBA')
mt = mt.resize((int(mt.width * H / mt.height * 0.78), int(H * 0.78)), Image.LANCZOS)
canvas.alpha_composite(tint(mt, (70, 60, 110), 150), (-40, 10))

# ── Lớp 2 + 3: chùa tháp silhouette, 2 biến thể màu = 2 tầng sâu (CC-BY, bart)
cn = Image.open(f'{ROOT}/assets/environment/minimalist-chinese-temple-tileset/'
                'Chinese Temple.png')
cn = key_out(cn, (255, 255, 255))
mauve, red = cn.crop((96, 0, 192, 96)), cn.crop((0, 0, 96, 96))

pav_m, pav_r = mauve.crop((0, 0, 80, 48)), red.crop((0, 0, 80, 48))
wall_m, wall_r = mauve.crop((0, 48, 96, 96)), red.crop((0, 48, 96, 96))

for x in (20, 150, 300, 410):                      # tầng xa
    canvas.alpha_composite(tint(pav_m, (60, 55, 100), 120), (x, 96))
for x in (-10, 120, 265, 395):                     # tầng gần hơn
    canvas.alpha_composite(tint(wall_r, (40, 30, 70), 70), (x, 150))

# ── Lớp 4: mái ngói chi tiết làm BỤC ĐỨNG (CC0, Clint Bellanger) ──────────
roof = key_out(Image.open(f'{ROOT}/assets/environment/oriental-roof-tiles/'
                          'roof_tiles.gif'), (223, 152, 90))
# Cắt 3 mảnh mái rời nhau -> 3 toà nhà để nhảy qua
slabs = [(roof.crop((60, 100, 300, 224)), (-30, 186)),
         (roof.crop((330, 60, 560, 224)), (190, 150)),
         (roof.crop((100, 100, 280, 224)), (400, 200))]
for img, pos in slabs:
    canvas.alpha_composite(img, pos)

# ── Nhân vật, đúng tỉ lệ thật, đặt ở tư thế đang nhảy giữa 2 mái ──────────
sheet = Image.open(f'{ROOT}/public/assets/sprites/ninja.png').convert('RGBA')
FW = 40  # khớp PreloadScene.ts: ninja = 40x29
frame = sheet.crop((FW * 15, 0, FW * 16, sheet.height))  # khung giữa nhịp nhảy
bbox = frame.getbbox()
if bbox:
    frame = frame.crop(bbox)
canvas.alpha_composite(frame, (165, 132))

canvas.convert('RGB').save(f'{OUT}/mockup-480x270.png')
canvas.convert('RGB').resize((W * 2, H * 2), Image.NEAREST).save(f'{OUT}/mockup-2x.png')
print('xong:', frame.size, '| sheet:', sheet.size)
