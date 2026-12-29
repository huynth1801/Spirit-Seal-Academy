#!/usr/bin/env python3
"""Sinh docs/04b-kich-ban.md — kịch bản dạng đọc, từ data/dialogue/*.json.

Chạy: python3 tools/export-script.py [data-dir] [out-file]
KHÔNG sửa tay file output — sửa JSON rồi chạy lại.
"""
import json, os, sys, glob

ORDER = [
    'act0-hub.json', 'act0-hub-tutorial.json',
    'act1-rung-tap-su.json', 'act1-rung-tap-su-mid.json',
    'act1-rung-tap-su-boss.json', 'act1-rung-tap-su-rescue.json',
    'act2-vach-da.json', 'act2-vach-da-mid.json',
    'act2-vach-da-boss.json', 'act2-vach-da-rescue.json',
    'act3-mat-that.json', 'act3-mat-that-mid.json',
    'act3-mat-that-boss.json', 'act3-mat-that-rescue.json',
    'act4-dinh-phong-an.json', 'act4-dinh-phong-an-phase2.json',
    'act4-dinh-phong-an-ending.json',
    'systemic.json',
]
TRIGGER_VI = {
    'onEnter': 'khi vào map', 'onObjective': 'khi đạt mốc mục tiêu',
    'onDefeat': 'khi hạ mục tiêu', 'onInteract': 'khi tương tác',
    'onSystem': 'bark hệ thống',
}

def main(data_dir='data', out='docs/04b-kich-ban.md'):
    chars = json.load(open(os.path.join(data_dir, 'characters.json'), encoding='utf-8'))['characters']
    name_of = {k: v['displayName'] for k, v in chars.items()}
    name_of['system'] = 'HỆ THỐNG'

    files = glob.glob(os.path.join(data_dir, 'dialogue', '*.json'))
    by_name = {os.path.basename(f): f for f in files}
    ordered = [by_name[n] for n in ORDER if n in by_name]
    ordered += [by_name[n] for n in sorted(by_name) if n not in ORDER]

    L = ['# 04b — Kịch bản đầy đủ (dạng đọc)', '',
         '> **FILE NÀY SINH TỰ ĐỘNG.** Đừng sửa tay.',
         '> Nguồn: `data/dialogue/*.json` · Sinh lại: `python3 tools/export-script.py`',
         '> Luật viết & giọng nhân vật: [`04-hoi-thoai.md`](./04-hoi-thoai.md)', '']

    total = 0
    for path in ordered:
        s = json.load(open(path, encoding='utf-8'))
        nodes = s['nodes']; total += len(nodes)
        trig = TRIGGER_VI.get(s.get('trigger', ''), s.get('trigger', '?'))
        L += [f"## `{s['sceneId']}`", '',
              f"**Map:** `{s['map']}` · **Kích hoạt:** {trig} · "
              f"**Bỏ qua được:** {'có' if s['skippable'] else 'không'} · "
              f"**~{s.get('estimatedSeconds', '?')}s** · {len(nodes)} node", '',
              f"<sub>`{os.path.basename(path)}`</sub>", '']
        for n in nodes:
            who = name_of.get(n['speaker'], n['speaker'])
            if n['speaker'] == 'system':
                L.append(f"- **[{who}]** `{n['line']}`")
            else:
                L.append(f"- **{who}:** “{n['line']}”")
            for c in n.get('choices') or []:
                L.append(f"    - ▸ *lựa chọn:* {c['label']}"
                         + (f" → `{c['triggerEvent']}`" if c.get('triggerEvent') else ''))
            meta = []
            if n.get('triggerEvent'): meta.append(f"⚙ `{n['triggerEvent']}`")
            if n.get('note'):         meta.append(f"📝 {n['note']}")
            if meta:
                L.append('    - ' + ' · '.join(meta))
        L.append('')

    L += ['---', '', f'**Tổng: {len(ordered)} scene · {total} node thoại.**', '']
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, 'w', encoding='utf-8').write('\n'.join(L))
    print(f'Đã sinh {out} — {len(ordered)} scene, {total} node')

if __name__ == '__main__':
    main(*(sys.argv[1:3] or ['data', 'docs/04b-kich-ban.md']))
