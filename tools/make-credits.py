import os, sys, json, collections
root = sys.argv[1]
IMG = ('.png','.jpg','.jpeg','.gif','.bmp','.aseprite','.ase','.xcf','.svg')
AUD = ('.ogg','.wav','.mp3','.flac','.aiff','.mid','.it','.xm','.mod')
FNT = ('.ttf','.otf','.fnt','.woff','.woff2')
def meta(p):
    d = {}
    f = os.path.join(p, 'SOURCE.txt')
    if os.path.exists(f):
        for line in open(f, encoding='utf-8', errors='replace'):
            if ':' in line:
                k, v = line.split(':', 1); d[k.strip()] = v.strip()
    return d
def count(p):
    c = collections.Counter(); total = 0
    for dp, dn, fn in os.walk(p):
        dn[:] = [x for x in dn if x != '__MACOSX']
        for f in fn:
            e = os.path.splitext(f)[1].lower()
            if e in IMG: c['img'] += 1
            elif e in AUD: c['audio'] += 1
            elif e in FNT: c['font'] += 1
            else: c['other'] += 1
            total += 1
    return c, total

CAT_TITLE = {'characters':'Nhân vật & quái', 'environment':'Map / tileset / background',
             'vfx':'Hiệu ứng (VFX)', 'sfx':'Âm thanh (SFX)', 'music':'Nhạc nền',
             'ui-font':'UI & font', 'ninja-adventure-pack':'Ninja Adventure Pack'}
rows, out = [], []
out.append('# CREDITS — Ninja School style game assets\n')
out.append('Toàn bộ asset dưới đây tải từ nguồn **CC0 / Public Domain** '
           '(dùng thương mại được, không bắt buộc ghi công — nhưng nên ghi).\n')
out.append('> Tên tác giả được trích tự động từ trang nguồn và **có thể lẫn tên người bình luận**. '
           'Trước khi phát hành, mở lại link `source` để xác nhận đúng tác giả + license.\n')
for cat in sorted(os.listdir(root)):
    cp = os.path.join(root, cat)
    if not os.path.isdir(cp) or cat == '_downloads': continue
    packs = [p for p in sorted(os.listdir(cp)) if os.path.isdir(os.path.join(cp, p))]
    if not packs: continue
    out.append(f'\n## {CAT_TITLE.get(cat, cat)}  (`assets/{cat}/`)\n')
    out.append('| Pack | Ảnh | Audio | Font | License | Nguồn |')
    out.append('|---|--:|--:|--:|---|---|')
    for pack in packs:
        pp = os.path.join(cp, pack)
        m = meta(pp); c, tot = count(pp)
        lic = m.get('license') or ('CC0 1.0' if 'cc0' in (m.get('license_badges') or '') else '?')
        src = m.get('source') or m.get('original') or ''
        link = f'[page]({src})' if src.startswith('http') else '—'
        out.append(f"| `{pack}` | {c['img']} | {c['audio']} | {c['font']} | {lic} | {link} |")
        rows.append({'category': cat, 'pack': pack, 'license': lic,
                     'authors': m.get('authors') or m.get('author') or '',
                     'source': src, 'images': c['img'], 'audio': c['audio'],
                     'fonts': c['font'], 'files_total': tot})
out.append('\n## Chi tiết tác giả\n')
for r in rows:
    if r['authors']:
        out.append(f"- `{r['pack']}` — {r['authors']}")
open(os.path.join(root, 'CREDITS.md'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
json.dump(rows, open(os.path.join(root, 'asset-index.json'), 'w', encoding='utf-8'),
          indent=2, ensure_ascii=False)
t = collections.Counter()
for r in rows:
    t['images'] += r['images']; t['audio'] += r['audio']; t['fonts'] += r['fonts']
print('packs:', len(rows), '| images:', t['images'], '| audio:', t['audio'], '| fonts:', t['fonts'])
