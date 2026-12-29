#!/usr/bin/env python3
"""Vẽ map Tiled ra PNG để soi bố cục. Chạy: python3 tools/preview-map.py <map.json> <out.png> [scale]"""
import json, os, sys
from PIL import Image, ImageDraw

def main() -> int:
    if len(sys.argv) < 3:
        print(__doc__); return 2
    src, dst = sys.argv[1], sys.argv[2]
    scale = int(sys.argv[3]) if len(sys.argv) > 3 else 2
    m = json.load(open(src, encoding='utf-8'))
    T, W, H = m['tilewidth'], m['width'], m['height']
    ts = m['tilesets'][0]
    img = Image.open(os.path.join(os.path.dirname(src), ts['image'])).convert('RGBA')
    cols = ts['columns']; first = ts['firstgid']

    out = Image.new('RGBA', (W*T, H*T), (24, 28, 40, 255))
    for layer in m['layers']:
        if layer['type'] != 'tilelayer': continue
        for i, gid in enumerate(layer['data']):
            if not gid: continue
            idx = gid - first
            c, r = idx % cols, idx // cols
            out.alpha_composite(img.crop((c*T, r*T, c*T+T, r*T+T)), ((i % W)*T, (i // W)*T))

    d = ImageDraw.Draw(out)
    colors = {'spawn': (80,255,120), 'enemy': (255,90,90), 'seal_pillar': (255,220,60),
              'cage': (120,200,255), 'chest': (255,160,60), 'exit': (200,120,255),
              'npc': (120,255,230), 'cutscene': (255,255,255), 'arena': (255,120,200),
              'tutorial': (180,180,255)}
    for layer in m['layers']:
        if layer['type'] != 'objectgroup': continue
        for o in layer['objects']:
            x, y = o['x'], o['y']
            col = colors.get(o['type'], (255,255,255))
            d.rectangle([x-3, y-3, x+T+3, y+T+3], outline=col, width=1)
            d.text((x, y-11), o['name'][:16], fill=col)

    out = out.resize((out.width*scale, out.height*scale), Image.NEAREST)
    out.save(dst)
    print(f'{dst} {out.size}')
    return 0

if __name__ == '__main__':
    sys.exit(main())
