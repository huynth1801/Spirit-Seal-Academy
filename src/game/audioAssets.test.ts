import { existsSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  AUDIO_FORMATS,
  MUSIC,
  MUSIC_VOLUME,
  SFX,
  SFX_SPECS,
  audioUrls,
  canPlaySfx,
  type SfxKey,
} from './audioAssets';

const ALL_SFX = Object.values(SFX);
const ALL_MUSIC = Object.values(MUSIC);

describe('audioUrls', () => {
  it('trả về đủ mọi định dạng, m4a đứng trước mp3', () => {
    expect(audioUrls('sfx-jump')).toEqual(['assets/audio/sfx-jump.m4a', 'assets/audio/sfx-jump.mp3']);
  });

  it('số đường dẫn bằng số định dạng khai báo', () => {
    expect(audioUrls('music-hub')).toHaveLength(AUDIO_FORMATS.length);
  });
});

describe('bảng âm lượng và nhịp nghỉ', () => {
  it('mọi tiếng đều có khai báo riêng, không sót cái nào', () => {
    expect(Object.keys(SFX_SPECS).sort()).toEqual([...ALL_SFX].sort());
  });

  it.each(ALL_SFX)('%s: âm lượng trong khoảng (0, 1]', (key) => {
    const volume = SFX_SPECS[key].volume;
    expect(volume).toBeGreaterThan(0);
    expect(volume).toBeLessThanOrEqual(1);
  });

  it.each(ALL_SFX)('%s: nhịp nghỉ không âm', (key) => {
    expect(SFX_SPECS[key].cooldownMs).toBeGreaterThanOrEqual(0);
  });

  it('nhạc nền nhỏ hơn mọi tiếng động — nhạc không được át tiếng đánh', () => {
    const quietestSfx = Math.min(...ALL_SFX.map((k) => SFX_SPECS[k].volume));
    expect(MUSIC_VOLUME).toBeLessThan(quietestSfx);
  });

  it('khoá nhạc và khoá tiếng động không trùng nhau', () => {
    const overlap = ALL_MUSIC.filter((m) => (ALL_SFX as readonly string[]).includes(m));
    expect(overlap).toEqual([]);
  });
});

describe('canPlaySfx', () => {
  it('cho phát lần đầu, khi chưa từng phát', () => {
    expect(canPlaySfx(SFX.hit, 1_000, undefined)).toBe(true);
  });

  it('chặn khi còn trong nhịp nghỉ', () => {
    // hit nghỉ 50ms; mới qua 49ms
    expect(canPlaySfx(SFX.hit, 1_049, 1_000)).toBe(false);
  });

  it('cho phát ĐÚNG lúc hết nhịp nghỉ — biên là cho qua', () => {
    expect(canPlaySfx(SFX.hit, 1_050, 1_000)).toBe(true);
  });

  it('cho phát khi đã qua lâu', () => {
    expect(canPlaySfx(SFX.hit, 9_999, 1_000)).toBe(true);
  });

  it('tiếng có nhịp nghỉ 0 thì phát bao nhiêu lần cũng được', () => {
    expect(SFX_SPECS[SFX.capture].cooldownMs).toBe(0);
    expect(canPlaySfx(SFX.capture, 1_000, 1_000)).toBe(true);
  });

  it('mỗi tiếng dùng nhịp nghỉ CỦA CHÍNH NÓ, không dùng chung một con số', () => {
    // playerHurt nghỉ 220ms, hit nghỉ 50ms — cùng mốc thời gian, kết quả khác nhau
    expect(canPlaySfx(SFX.hit, 1_100, 1_000)).toBe(true);
    expect(canPlaySfx(SFX.playerHurt, 1_100, 1_000)).toBe(false);
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'ném lỗi khi "now" là %p',
    (now) => {
      expect(() => canPlaySfx(SFX.hit, now, 0)).toThrow(/hữu hạn/);
    },
  );
});

/**
 * Chốt chặn thật: quên chạy `tools/make-audio.py` thì Phaser báo lỗi tải ở
 * console rồi game chạy tiếp trong im lặng — đúng kiểu hỏng không ai nhận ra.
 */
describe('file âm thanh có thật trên đĩa', () => {
  const keys: string[] = [...ALL_SFX, ...ALL_MUSIC];

  it.each(keys)('%s: có đủ file cho mọi định dạng khai báo', (key) => {
    for (const url of audioUrls(key)) {
      const path = `public/${url}`;
      expect(existsSync(path), `thiếu ${path}`).toBe(true);
      expect(statSync(path).size, `${path} rỗng`).toBeGreaterThan(500);
    }
  });

  it('tiếng động phải nhẹ — nặng là lấy nhầm file nhạc dài', () => {
    for (const key of ALL_SFX as SfxKey[]) {
      const bytes = statSync(`public/assets/audio/${key}.m4a`).size;
      expect(bytes, `${key} nặng ${String(bytes)} byte`).toBeLessThan(60_000);
    }
  });
});
