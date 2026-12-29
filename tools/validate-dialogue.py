#!/usr/bin/env python3
"""Kiểm tra tính toàn vẹn của data/dialogue/*.json.

Chạy: python3 tools/validate-dialogue.py [data-dir]
Thoát mã 1 nếu có lỗi. Dùng được trong pre-commit / CI.
"""
import json, os, re, sys, glob

MAX_WORDS = 18
ID_RE = re.compile(r'^[a-z0-9_]+$')
HEX_RE = re.compile(r'^#[0-9A-Fa-f]{6}$')
EVENT_RE = re.compile(r'^[a-z_]+(:[A-Za-z0-9_,.]+)?$')

def main(data_dir):
    errors, warnings = [], []

    chars_path = os.path.join(data_dir, 'characters.json')
    chars = json.load(open(chars_path, encoding='utf-8'))
    speakers = set(chars['characters']) | {'system'}
    tints = {k: v.get('portraitTint') for k, v in chars['characters'].items()}

    files = sorted(glob.glob(os.path.join(data_dir, 'dialogue', '*.json')))
    if not files:
        print('Không tìm thấy file thoại nào.'); return 1

    seen_ids = {}          # dialogueId -> file
    all_events = []
    total_nodes = 0

    for path in files:
        name = os.path.basename(path)
        try:
            scene = json.load(open(path, encoding='utf-8'))
        except json.JSONDecodeError as e:
            errors.append(f'{name}: JSON hỏng — {e}'); continue

        for key in ('sceneId', 'map', 'skippable', 'nodes'):
            if key not in scene:
                errors.append(f'{name}: thiếu trường bắt buộc "{key}"')
        if 'nodes' not in scene:
            continue

        local_ids = {n.get('dialogueId') for n in scene['nodes']}

        for i, n in enumerate(scene['nodes']):
            total_nodes += 1
            where = f'{name}[{i}] {n.get("dialogueId", "?")}'

            did = n.get('dialogueId')
            if not did or not ID_RE.match(did):
                errors.append(f'{where}: dialogueId sai định dạng')
            elif did in seen_ids:
                errors.append(f'{where}: dialogueId trùng với {seen_ids[did]}')
            else:
                seen_ids[did] = name

            sp = n.get('speaker')
            if sp not in speakers:
                errors.append(f'{where}: speaker "{sp}" không có trong characters.json')

            line = n.get('line')
            if not isinstance(line, str) or not line.strip():
                errors.append(f'{where}: line rỗng hoặc không phải chuỗi')
            else:
                words = len(line.split())
                if words > MAX_WORDS:
                    errors.append(f'{where}: {words} từ, vượt trần {MAX_WORDS} — "{line[:50]}..."')

            tint = n.get('portraitTint')
            if tint is not None:
                if not HEX_RE.match(tint):
                    errors.append(f'{where}: portraitTint "{tint}" không phải hex 6 ký tự')
                elif sp in tints and tints[sp] and tint.upper() != tints[sp].upper():
                    warnings.append(f'{where}: tint {tint} lệch màu mặc định của {sp} ({tints[sp]})')

            nxt = n.get('nextId', ...)
            if nxt is ...:
                errors.append(f'{where}: thiếu nextId (dùng null nếu là node cuối)')
            elif nxt is not None and nxt not in local_ids:
                errors.append(f'{where}: nextId "{nxt}" không tồn tại trong scene này')

            for c in n.get('choices') or []:
                if c.get('nextId') not in local_ids:
                    errors.append(f'{where}: choice trỏ tới "{c.get("nextId")}" không tồn tại')
                if c.get('triggerEvent'):
                    all_events.append((where, c['triggerEvent']))

            ev = n.get('triggerEvent')
            if ev:
                all_events.append((where, ev))

        # node cuối phải có ít nhất một nextId=null để thoát được
        if not any(n.get('nextId') is None for n in scene['nodes']):
            errors.append(f'{name}: không có node nào nextId=null — scene không thoát được')

    for where, ev in all_events:
        if not EVENT_RE.match(ev):
            warnings.append(f'{where}: triggerEvent "{ev}" lệch quy ước "verb:target"')

    print(f'Đã kiểm tra {len(files)} scene, {total_nodes} node, {len(set(e for _, e in all_events))} loại sự kiện.')
    for w in warnings:
        print('  CẢNH BÁO:', w)
    for e in errors:
        print('  LỖI:', e)
    if errors:
        print(f'\n✗ {len(errors)} lỗi.'); return 1
    print(f'\n✓ Hợp lệ. {len(warnings)} cảnh báo.'); return 0

if __name__ == '__main__':
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else 'data'))
