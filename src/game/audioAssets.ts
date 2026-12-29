/**
 * Khai báo âm thanh. DỮ LIỆU thuần, cố ý không import Phaser để test chạy
 * được ở môi trường node.
 *
 * File do `tools/make-audio.py` sinh ra, mỗi tiếng hai định dạng .m4a + .mp3;
 * Phaser tự chọn định dạng trình duyệt hỗ trợ và CHỈ tải một cái.
 */

export const SFX = {
  attack: 'sfx-attack',
  attackHeavy: 'sfx-attack-heavy',
  hit: 'sfx-hit',
  enemyDie: 'sfx-enemy-die',
  playerHurt: 'sfx-player-hurt',
  jump: 'sfx-jump',
  shuriken: 'sfx-shuriken',
  parry: 'sfx-parry',
  gemThrow: 'sfx-gem-throw',
  capture: 'sfx-capture',
} as const;

export type SfxKey = (typeof SFX)[keyof typeof SFX];

export const MUSIC = {
  hub: 'music-hub',
  forest: 'music-forest',
} as const;

export type MusicKey = (typeof MUSIC)[keyof typeof MUSIC];

/** Định dạng theo thứ tự ưu tiên. m4a trước: lặp nhạc khít hơn và Safari phát được. */
export const AUDIO_FORMATS = ['m4a', 'mp3'] as const;

export const audioUrls = (key: string): string[] =>
  AUDIO_FORMATS.map((ext) => `assets/audio/${key}.${ext}`);

interface SfxSpec {
  /** Âm lượng riêng. Cân bằng BẰNG TAI, không phải cho bằng nhau hết. */
  readonly volume: number;
  /**
   * Khoảng nghỉ tối thiểu giữa hai lần phát cùng một tiếng, tính bằng ms.
   *
   * Không có nó thì combo 3 nhát trúng 2 quái cùng lúc sẽ phát 6 tiếng "hit"
   * chồng lên nhau trong một phần mười giây — nghe thành tiếng rẹt chứ không
   * ra tiếng đánh trúng.
   */
  readonly cooldownMs: number;
}

export const SFX_SPECS: Readonly<Record<SfxKey, SfxSpec>> = {
  [SFX.attack]: { volume: 0.4, cooldownMs: 60 },
  [SFX.attackHeavy]: { volume: 0.55, cooldownMs: 60 },
  [SFX.hit]: { volume: 0.45, cooldownMs: 50 },
  [SFX.enemyDie]: { volume: 0.55, cooldownMs: 40 },
  [SFX.playerHurt]: { volume: 0.6, cooldownMs: 220 },
  [SFX.jump]: { volume: 0.3, cooldownMs: 90 },
  [SFX.shuriken]: { volume: 0.4, cooldownMs: 80 },
  [SFX.parry]: { volume: 0.7, cooldownMs: 100 },
  [SFX.gemThrow]: { volume: 0.45, cooldownMs: 120 },
  [SFX.capture]: { volume: 0.8, cooldownMs: 0 },
};

export const MUSIC_VOLUME = 0.25;

/** Khoá lưu lựa chọn tắt tiếng trong localStorage. */
export const MUTE_STORAGE_KEY = 'ninja-school:muted';

/**
 * Có được phát tiếng này ở thời điểm `now` không?
 *
 * `lastPlayedAt` là lần phát gần nhất của ĐÚNG tiếng đó, hoặc `undefined` nếu
 * chưa từng phát.
 */
export function canPlaySfx(
  key: SfxKey,
  now: number,
  lastPlayedAt: number | undefined,
): boolean {
  if (!Number.isFinite(now)) throw new Error(`canPlaySfx: "now" phải hữu hạn, nhận ${String(now)}`);
  if (lastPlayedAt === undefined) return true;
  return now - lastPlayedAt >= SFX_SPECS[key].cooldownMs;
}
