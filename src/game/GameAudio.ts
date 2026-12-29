import Phaser from 'phaser';
import {
  canPlaySfx,
  MUSIC,
  MUSIC_VOLUME,
  MUTE_STORAGE_KEY,
  SFX_SPECS,
  type MusicKey,
  type SfxKey,
} from './audioAssets';

/**
 * Phát âm thanh cho một cảnh chơi.
 *
 * Mỗi cảnh dựng một cái; nhạc nền thì bám vào `sound` của cả game nên không bị
 * cắt khi đổi màn, trừ khi đổi sang bản nhạc khác.
 */
export class GameAudio {
  private readonly scene: Phaser.Scene;
  private readonly lastPlayed = new Map<SfxKey, number>();
  /**
   * Chỉ giữ KHOÁ, không giữ đối tượng âm thanh: `scene.sound` là kiểu hợp của
   * ba loại manager (WebAudio / HTML5 / không có tiếng) nên mỗi loại trả về
   * một lớp Sound khác nhau. Để manager của Phaser tự giữ và tra theo khoá thì
   * khỏi phải ép kiểu lung tung.
   */
  private musicKey: MusicKey | null = null;

  /**
   * Cảnh đã đóng chưa. Cần cờ này vì listener chờ-mở-khoá nằm trên bộ quản lý
   * âm thanh CỦA CẢ GAME, sống lâu hơn cảnh.
   */
  private shutDown = false;
  private pendingUnlock: (() => void) | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.scene.sound.mute = GameAudio.readMuted();
    this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.shutDown = true;
      this.lastPlayed.clear();
      // Gỡ listener chờ-mở-khoá: nó bám vào `scene.sound` của CẢ GAME, nên nếu
      // người chơi đổi màn trước khi chạm vào trang thì nó vẫn nổ sau đó và
      // gọi vào một cảnh đã chết.
      if (this.pendingUnlock !== null) {
        this.scene.sound.off(Phaser.Sound.Events.UNLOCKED, this.pendingUnlock);
        this.pendingUnlock = null;
      }
    });
  }

  /**
   * Trình duyệt chặn phát tiếng cho tới khi người dùng chạm vào trang. Phaser
   * tự mở khoá khi có thao tác đầu tiên, nhưng nhạc nền gọi TRƯỚC lúc đó sẽ im
   * luôn — nên phải phát lại ngay khi mở khoá xong.
   */
  private whenUnlocked(run: () => void): void {
    if (this.shutDown) return;
    if (!this.scene.sound.locked) {
      run();
      return;
    }
    const listener = (): void => {
      this.pendingUnlock = null;
      if (!this.shutDown) run();
    };
    this.pendingUnlock = listener;
    this.scene.sound.once(Phaser.Sound.Events.UNLOCKED, listener);
  }

  play(key: SfxKey): void {
    if (this.shutDown || this.scene.sound.locked) return;
    const now = this.scene.time.now;
    if (!canPlaySfx(key, now, this.lastPlayed.get(key))) return;
    this.lastPlayed.set(key, now);
    this.scene.sound.play(key, { volume: SFX_SPECS[key].volume });
  }

  private isPlaying(key: MusicKey): boolean {
    return this.scene.sound.getAllPlaying().some((sound) => sound.key === key);
  }

  /** Đổi nhạc nền. Bản đang phát sẵn thì để yên, không khởi động lại từ đầu. */
  playMusic(key: MusicKey): void {
    if (this.isPlaying(key)) {
      this.musicKey = key;
      return;
    }
    this.stopMusic();
    this.musicKey = key;
    this.whenUnlocked(() => {
      if (this.musicKey !== key) return; // đã đổi ý trong lúc chờ mở khoá
      this.scene.sound.play(key, { loop: true, volume: MUSIC_VOLUME });
    });
  }

  /**
   * Tắt MỌI bản nhạc nền, không chỉ bản cảnh này đang giữ.
   *
   * Mỗi cảnh dựng một GameAudio riêng, nên cảnh mới không biết gì về bản nhạc
   * cảnh cũ đang phát. Trước đây nó chỉ tắt bản của chính mình (lúc đó là
   * `null`) nên đi từ Map 0 sang Map 1 là hai bản nhạc chồng lên nhau — đã đo
   * thấy tận nơi. Bộ quản lý âm thanh là của CẢ GAME, nên phải quét theo nó.
   */
  stopMusic(): void {
    for (const key of Object.values(MUSIC)) {
      this.scene.sound.stopByKey(key);
      this.scene.sound.removeByKey(key);
    }
    this.musicKey = null;
  }

  get muted(): boolean {
    return this.scene.sound.mute;
  }

  /** Trả về trạng thái MỚI để chỗ gọi hiện thông báo. */
  toggleMute(): boolean {
    const next = !this.scene.sound.mute;
    this.scene.sound.mute = next;
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, next ? '1' : '0');
    } catch (err: unknown) {
      // Chế độ riêng tư của Safari ném lỗi khi ghi localStorage. Tắt tiếng vẫn
      // có tác dụng trong phiên này, chỉ là không nhớ được sang lần sau.
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`Không lưu được lựa chọn tắt tiếng: ${message}`);
    }
    return next;
  }

  private static readMuted(): boolean {
    try {
      return localStorage.getItem(MUTE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }
}
