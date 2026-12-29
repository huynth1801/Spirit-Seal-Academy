/**
 * Số tinh chỉnh. Để tập trung một chỗ vì cân bằng game là chuyện sửa đi sửa lại —
 * rải rác trong code thì mỗi lần chỉnh lại phải đi lùng.
 */

export const TILE = 16;

/** GID tile đặc / tile bục gỗ một chiều — khớp `tools/make-maps.py`. */
export const SOLID_GIDS = [68, 69, 71, 110] as const;
export const ONEWAY_GIDS = [4, 5, 7] as const;

export const PLAYER = {
  /** Thân vật lý 12×15, nhỏ hơn khung sprite 40×29 — khung thừa là đệm trong suốt. */
  bodyWidth: 12,
  bodyHeight: 15,
  bodyOffsetX: 14,
  bodyOffsetY: 10,
  maxHp: 100,
  runSpeed: 110,
  /** -330 với trọng lực 900 => đỉnh nhảy 60px ≈ 3.8 tile, tầm xa ≈ 5 tile. */
  jumpVelocity: -330,
  /** Nhảy hụt mép bục vẫn nhảy được trong 100ms — người chơi casual cần khoảng dung sai này. */
  coyoteMs: 100,
  /** Bấm nhảy sớm 120ms trước khi chạm đất vẫn ăn. */
  jumpBufferMs: 120,
  /** Nhả nút sớm thì cắt đà lên => nhảy ngắn. */
  shortHopMultiplier: 0.45,
  invulnerableMs: 700,
  knockbackX: 90,
  knockbackY: -160,
} as const;

/**
 * Mọi con số ở đây lấy thẳng từ docs/02-gameplay.md §2.1 — KHÔNG tự đặt.
 * Sửa ở đây mà không sửa tài liệu là làm hỏng nguồn sự thật của test.
 */
export const COMBO = {
  /** 12 / 14 / 22 — nhát 3 nặng hẳn để có cảm giác kết liễu. */
  damage: [12, 14, 22] as const,
  /** Cửa sổ nối nhát tiếp theo: 0,35s. Quá hạn thì combo reset về nhát 1. */
  windowMs: 350,
  /** Thời gian khoá nhân vật trong mỗi nhát. */
  activeMs: [140, 140, 200] as const,
  /** Khoá 0,5s sau nhát 3 — hình phạt cho việc tham đòn. */
  recoveryMs: 500,
  /** Đẩy lùi của nhát 3, tính bằng pixel. */
  finisherKnockbackPx: 24,
  hitboxWidth: 18,
  hitboxHeight: 14,
  hitboxOffsetX: 10,
} as const;

export const SHURIKEN = {
  damage: 6,
  speed: 260,
  cooldownMs: 500,
  lifetimeMs: 1_400,
  gravityY: 0,
} as const;

/** Nén Ấn: giữ để tích, quá hạn thì TỰ CHOÁNG — rủi ro là thứ làm chiêu này đáng học. */
export const CHARGE_SEAL = {
  // 800 chứ không phải 400: docs/02 §3.1 ghi Nén Ấn cấp L1 là "giữ 0.8s".
  // Con số 0.4s là cấp 1 của Tam Ấn (L4), một kỹ năng khác — xem bảng ở
  // docs/02. Test `chargeSeal.test.ts` đối chiếu thẳng với tài liệu.
  minChargeMs: 800,
  maxChargeMs: 1_600,
  selfStunMs: 800,
  damageAtMin: 10,
  damageAtMax: 26,
  stunMsAtMax: 1_200,
  radius: 34,
  cooldownMs: 1_200,
} as const;

/** Hitstop + rung màn: ba mức theo độ nặng của cú đánh (docs/02 §3). */
/**
 * Ba tín hiệu khi quái trúng đòn. Để chung một chỗ vì chúng RÀNG BUỘC lẫn nhau,
 * không phải ba con số độc lập — xem `hitFeedback.test.ts`.
 */
export const HIT_FEEDBACK = {
  /** Chớp trắng. Trong lúc chớp, quái là mảng trắng đặc, không đọc ra hình. */
  flashMs: 70,
  /** Quái giữ dáng co rúm và ngừng hành vi bấy nhiêu lâu. */
  hurtMs: 170,
  /** Vận tốc bật ngược, px/s. */
  knockbackX: 70,
} as const;

/** Rơi quá mép dưới bản đồ bấy nhiêu pixel thì coi như đã rơi khỏi thế giới. */
export const FELL_OUT_MARGIN = 24;

export const JUICE = {
  hitstopMs: { light: 50, medium: 60, heavy: 90 },
  shake: { light: 0.002, medium: 0.004, heavy: 0.008 },
  shakeMs: { light: 60, medium: 90, heavy: 140 },
  damageTextRiseY: 18,
  damageTextMs: 520,
} as const;

export type JuiceWeight = keyof typeof JUICE.hitstopMs;

export const CAMERA = { lerp: 0.12, deadzoneWidth: 60, deadzoneHeight: 40 } as const;

/** Rơi xuống dưới đáy map => hồi sinh tại mốc an toàn gần nhất. */
export const FALL_DAMAGE = 12;

/**
 * Phần NHÌN THẤY của Hỏa Phản. Phần luật (cửa sổ 0,18s, hệ số phản) nằm ở
 * `src/rules/parry.ts` để test được headless.
 */
export const PARRY_FX = {
  /** Cung chắn hiện trước mặt: bán kính, nửa góc mở (độ), độ dày nét. */
  arcRadius: 15,
  arcHalfAngleDeg: 62,
  arcThickness: 3,
  arcOffsetX: 3,
  /** Bung ra trong bao lâu — ngắn, chỉ để mắt bắt được là nút đã ăn. */
  popMs: 70,
  /** Lúc giơ đỡ nhưng chưa ăn đòn. */
  guardColor: 0x6f_c3_ff,
  guardAlpha: 0.55,
  /** Đỡ trúng. */
  successColor: 0xff_d7_5b,
  /** Bấm hụt — xám, báo cho người chơi biết mình vừa hụt. */
  whiffColor: 0x8a_8a_96,
  whiffAlpha: 0.3,
  popupText: 'PHẢN!',
  popupColor: '#FFD75B',
} as const;
