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

def license_of(badges: str) -> str:
    """Đọc badge license trên trang nguồn. Thứ tự quan trọng: phải kiểm 'cc-by-sa'
    và 'cc-by' TRƯỚC 'cc0', vì chuỗi badge có thể chứa nhiều giá trị."""
    b = badges.lower()
    for key, name in (('cc-by-sa', 'CC-BY-SA'), ('cc-by', 'CC-BY'),
                      ('cc0', 'CC0 1.0'), ('oga-by', 'OGA-BY'), ('gpl', 'GPL')):
        if key in b:
            return name
    return '?'


CAT_TITLE = {'characters':'Nhân vật & quái', 'environment':'Map / tileset / background',
             'vfx':'Hiệu ứng (VFX)', 'sfx':'Âm thanh (SFX)', 'music':'Nhạc nền',
             'ui-font':'UI & font', 'ninja-adventure-pack':'Ninja Adventure Pack'}
rows, out = [], []
out.append('# CREDITS — Ninja School style game assets\n')
out.append('Asset dưới đây là **CC0** hoặc **CC-BY**, đều dùng thương mại được.\n')
out.append('> **CC-BY thì BẮT BUỘC ghi công** — không ghi là vi phạm license, không phải '
           'chuyện lịch sự. Danh sách CC-BY nằm ở mục riêng cuối file này.\n')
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
        lic = m.get('license') or license_of(m.get('license_badges') or '')
        src = m.get('source') or m.get('original') or ''
        link = f'[page]({src})' if src.startswith('http') else '—'
        out.append(f"| `{pack}` | {c['img']} | {c['audio']} | {c['font']} | {lic} | {link} |")
        rows.append({'category': cat, 'pack': pack, 'license': lic,
                     'authors': m.get('authors') or m.get('author') or '',
                     'attribution': m.get('attribution') or '',
                     'source': src, 'images': c['img'], 'audio': c['audio'],
                     'fonts': c['font'], 'files_total': tot})
# "CC0 1.0", "CC0 1.0 (Public Domain)", "CC0 1.0 ... no attribution required" đều là
# CC0 — so khớp theo tiền tố, đừng so bằng chuỗi. Riêng '?' là CHƯA RÕ, phải nêu
# ra để người phát hành tự kiểm, không được im lặng coi như CC0.
def needs_credit(lic: str) -> bool:
    return not lic.upper().startswith('CC0')

attributed = [r for r in rows if needs_credit(r['license'])]
unknown = [r for r in attributed if r['license'] == '?']
out.append('\n## BẮT BUỘC ghi công (không phải CC0)\n')
if attributed:
    out.append('| Pack | License | Tác giả | Yêu cầu của tác giả | Nguồn |')
    out.append('|---|---|---|---|---|')
    for r in attributed:
        out.append(f"| `{r['pack']}` | {r['license']} | {r['authors'] or '?'} | "
                   f"{r['attribution'] or '—'} | [page]({r['source']}) |")
else:
    out.append('Hiện không có pack nào ngoài CC0.')
if unknown:
    out.append(f'\n> **CHƯA RÕ license: {len(unknown)} pack** (cột License = `?`). '
               'Phải mở link nguồn xác nhận TRƯỚC khi phát hành — chưa rõ thì không '
               'được mặc định coi là CC0.\n')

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
