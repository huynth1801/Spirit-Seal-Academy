import os, sys, html, json, urllib.parse
root = sys.argv[1]
IMG = ('.png', '.jpg', '.jpeg', '.gif')
AUD = ('.ogg', '.wav', '.mp3', '.flac')
PER_PACK = 60
CATS = ['characters', 'environment', 'vfx', 'ninja-adventure-pack', 'ui-font',
        'concept-art', 'sfx', 'music']

def rel(p): return os.path.relpath(p, root).replace(os.sep, '/')

def url(p): return urllib.parse.quote(rel(p))  # encodes spaces, #, etc.

def collect(pack_dir, exts):
    out = []
    for dp, dn, fn in os.walk(pack_dir):
        dn[:] = [d for d in dn if d != '__MACOSX']
        for f in sorted(fn):
            if f.lower().endswith(exts): out.append(os.path.join(dp, f))
    return out

parts = ["""<!doctype html><html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Asset preview — Ninja School</title><style>
:root{color-scheme:dark}
body{margin:0;background:#12141a;color:#e6e8ee;font:14px/1.5 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
header{position:sticky;top:0;background:#0d0f14ee;backdrop-filter:blur(8px);padding:14px 20px;border-bottom:1px solid #262b36;z-index:9}
h1{margin:0 0 6px;font-size:17px}
nav a{color:#8fb7ff;margin-right:14px;text-decoration:none;font-size:13px}
nav a:hover{text-decoration:underline}
h2{margin:34px 20px 4px;font-size:16px;color:#ffd479;border-bottom:1px solid #262b36;padding-bottom:6px}
h3{margin:22px 20px 6px;font-size:13px;font-weight:600;color:#c3cad8}
h3 a{color:#6f8db8;font-weight:400;font-size:12px;margin-left:8px}
.g{display:flex;flex-wrap:wrap;gap:8px;padding:4px 20px}
.c{background:#1b1f28;border:1px solid #2a3040;border-radius:6px;padding:6px;width:116px}
.c img{display:block;width:104px;height:104px;object-fit:contain;image-rendering:pixelated;background:
 repeating-conic-gradient(#2b313d 0 25%,#232934 0 50%) 0 0/14px 14px}
.c span{display:block;font-size:10px;color:#8b93a5;margin-top:4px;word-break:break-all;line-height:1.3}
.aud{padding:4px 20px}
.aud div{display:flex;align-items:center;gap:10px;margin:3px 0;font-size:12px;color:#aab2c3}
.aud audio{height:26px}
.more{padding:2px 20px;font-size:12px;color:#8b93a5}
</style></head><body>
<header><h1>Asset preview — Ninja School style</h1><nav>"""]
parts.append(''.join(f'<a href="#{c}">{c}</a>' for c in CATS))
parts.append('</nav></header>')

for cat in CATS:
    cp = os.path.join(root, cat)
    if not os.path.isdir(cp): continue
    parts.append(f'<h2 id="{html.escape(cat)}">{html.escape(cat)}</h2>')
    for pack in sorted(os.listdir(cp)):
        pp = os.path.join(cp, pack)
        if not os.path.isdir(pp): continue
        src = ''
        sf = os.path.join(pp, 'SOURCE.txt')
        if os.path.exists(sf):
            for line in open(sf, encoding='utf-8', errors='replace'):
                if line.startswith(('source:', 'original:')) and 'http' in line:
                    src = line.split(':', 1)[1].strip(); break
        link = f' <a href="{html.escape(src)}" target="_blank" rel="noopener">nguồn ↗</a>' if src else ''
        imgs = collect(pp, IMG); auds = collect(pp, AUD)
        if not imgs and not auds: continue
        parts.append(f'<h3>{html.escape(pack)} <span style="color:#6b7280;font-weight:400">'
                     f'({len(imgs)} ảnh, {len(auds)} audio)</span>{link}</h3>')
        if imgs:
            parts.append('<div class="g">')
            for p in imgs[:PER_PACK]:
                r = html.escape(url(p))
                parts.append(f'<div class="c"><img loading="lazy" src="{r}" alt="">'
                             f'<span>{html.escape(os.path.basename(p))}</span></div>')
            parts.append('</div>')
            if len(imgs) > PER_PACK:
                parts.append(f'<p class="more">… +{len(imgs)-PER_PACK} ảnh nữa trong <code>'
                             f'{html.escape(rel(pp))}/</code></p>')
        if auds:
            parts.append('<div class="aud">')
            for p in auds[:12]:
                r = html.escape(url(p))
                parts.append(f'<div><audio controls preload="none" src="{r}"></audio>'
                             f'<span>{html.escape(os.path.basename(p))}</span></div>')
            parts.append('</div>')
            if len(auds) > 12:
                parts.append(f'<p class="more">… +{len(auds)-12} file audio nữa</p>')
parts.append('</body></html>')
open(os.path.join(root, 'preview.html'), 'w', encoding='utf-8').write('\n'.join(parts))
print('preview.html written')
