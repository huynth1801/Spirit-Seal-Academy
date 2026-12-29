#!/usr/bin/env python3
"""Chép và chuyển mã âm thanh game từ asset CC0 trong assets/.

Mỗi tiếng xuất ra HAI định dạng:
  .m4a  — AAC. Ưu tiên: lặp nhạc nền khít hơn và Safari phát được.
  .mp3  — bản dự phòng, không trình duyệt nào từ chối.
Phaser tự chọn định dạng trình duyệt hỗ trợ khi ta khai báo cả hai.

KHÔNG dùng Ogg Vorbis: bản ffmpeg trên máy này không có libvorbis, chỉ có bộ mã
hoá vorbis thử nghiệm chất lượng kém. Vả lại nhiều phiên bản Safari không phát
được Ogg, nên vẫn phải có m4a — thêm ogg chỉ tốn dung lượng.

Mọi tiếng được chuẩn hoá về cùng mức đỉnh, nếu không tiếng chém sẽ to gấp mấy
lần tiếng nhảy chỉ vì file gốc khác nhau.

Chạy: python3 tools/make-audio.py
"""
from __future__ import annotations

import os
import re
import subprocess

NINJA = 'assets/ninja-adventure-pack/art-by-pixelboy-aaa/audio'
NINJA_MUSIC = 'assets/ninja-adventure-pack/NinjaAdventure-main/audio/music'
ULTIMATE = ('assets/sfx/sfx-the-ultimate-2017-16-bit-mini-pack/'
            'SFX- The Ultimate 2017 16 bit Mini pack/SFX- The Ultimate 2017 16 bit Mini pack')
SUPERPOWERS = ('assets/sfx/superpowers-assets-sound-effects/'
               'superpowers-asset-packs-soundeffects_2/sound effects')
CC0V2 = 'assets/sfx/100-cc0-sfx-2/sfx_100_v2'
OUT = 'public/assets/audio'

# Mức đỉnh đích (dBFS). Để -3 chứ không phải 0: còn chỗ trống cho nhiều tiếng
# chồng lên nhau mà không vỡ tiếng.
PEAK_SFX_DB = -3.0
PEAK_MUSIC_DB = -9.0   # nhạc nền phải lùi sau tiếng động, không được át

# (tên trong game, đường dẫn nguồn, có phải nhạc nền không)
TRACKS: list[tuple[str, str, bool]] = [
    ('sfx-attack',      f'{NINJA}/attack/slash.wav',          False),
    ('sfx-attack-heavy', f'{NINJA}/sword.wav',                False),
    ('sfx-hit',         f'{NINJA}/hit.wav',                   False),
    ('sfx-enemy-die',   f'{NINJA}/death.wav',                 False),
    ('sfx-player-hurt', f'{ULTIMATE}/Ouch/Ogg/Ouch__003.ogg', False),
    ('sfx-jump',        f'{ULTIMATE}/Jump/Ogg/Jump__008.ogg', False),
    # Tiếng tên bắn, KHÔNG dùng tiếng gió sfx100v2_air_01: nó dài 2,6 giây nên
    # vẫn còn kêu khi phi tiêu đã cắm vào quái từ lâu.
    ('sfx-shuriken',    f'{SUPERPOWERS}/western-fps-2d/arrow.ogg', False),
    ('sfx-parry',       f'{CC0V2}/sfx100v2_metal_hit_01.ogg', False),
    ('sfx-gem-throw',   f'{ULTIMATE}/Pew/Ogg/Pew__003.ogg',   False),
    ('sfx-capture',     f'{ULTIMATE}/Powerup/Ogg/Powerup__005.ogg', False),
    ('music-hub',       f'{NINJA_MUSIC}/theme_lost_village.ogg',    True),
    ('music-forest',    f'{NINJA_MUSIC}/theme_plain.ogg',           True),
]


def run(args: list[str]) -> str:
    done = subprocess.run(args, capture_output=True, text=True, check=False)
    return done.stderr + done.stdout


def peak_db(path: str) -> float:
    """Đỉnh hiện tại của file, theo dBFS. 0 nghĩa là đã chạm trần."""
    out = run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'volumedetect',
               '-f', 'null', '-'])
    found = re.search(r'max_volume:\s*(-?[\d.]+) dB', out)
    if found is None:
        raise RuntimeError(f'Không đọc được mức đỉnh của {path}')
    return float(found.group(1))


FORMATS = ('m4a', 'mp3')


def encode(src: str, dst: str, gain_db: float, music: bool) -> None:
    # Nhạc nền 36-40 giây: 96k stereo đã quá đủ cho nhạc chiptune, 128k chỉ
    # làm nặng lần tải đầu thêm 25% mà không nghe ra khác biệt.
    rate = '96k' if music else '80k'
    common = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', src,
              '-ac', '2' if music else '1',   # tiếng động mono: nhẹ nửa dung lượng
              '-af', f'volume={gain_db:.2f}dB', '-b:a', rate]
    subprocess.run([*common, '-c:a', 'aac', f'{dst}.m4a'], check=True)
    subprocess.run([*common, '-c:a', 'libmp3lame', f'{dst}.mp3'], check=True)


def build() -> None:
    os.makedirs(OUT, exist_ok=True)
    print(f'Chuyển {len(TRACKS)} tiếng sang ' + ' + '.join('.' + f for f in FORMATS))
    total = 0
    for name, src, music in TRACKS:
        if not os.path.exists(src):
            raise FileNotFoundError(f'{name}: thiếu nguồn {src}')
        target = PEAK_MUSIC_DB if music else PEAK_SFX_DB
        gain = target - peak_db(src)
        encode(src, f'{OUT}/{name}', gain, music)
        size = sum(os.path.getsize(f'{OUT}/{name}.{e}') for e in FORMATS)
        total += size
        print(f'  {name:17s} {gain:+6.1f} dB   {size / 1024:7.1f} KB  ← {os.path.basename(src)}')
    print(f'  {"TỔNG":17s}            {total / 1024:9.1f} KB')


if __name__ == '__main__':
    build()
