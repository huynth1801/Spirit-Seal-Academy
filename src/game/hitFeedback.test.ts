import { describe, expect, it } from 'vitest';
import { FELL_OUT_MARGIN, HIT_FEEDBACK, JUICE } from './constants';

/**
 * Ba tín hiệu khi quái trúng đòn RÀNG BUỘC lẫn nhau. Chỉnh một con số mà quên
 * hai con còn lại là hỏng cảm giác đánh đấm, nhưng game vẫn chạy, test vẫn
 * xanh, và không ai biết cho tới lúc chơi thử. Đây là chỗ bắt chuyện đó.
 */
describe('ràng buộc giữa chớp trắng và dáng co rúm', () => {
  it('chớp trắng phải TẮT TRƯỚC khi hết dáng co rúm', () => {
    // Đang chớp thì quái là mảng trắng đặc, không đọc ra hình. Chớp dài hơn
    // dáng nghĩa là người chơi không bao giờ nhìn thấy quái co rúm.
    expect(HIT_FEEDBACK.flashMs).toBeLessThan(HIT_FEEDBACK.hurtMs);
  });

  it('còn ít nhất 80ms nhìn rõ dáng sau khi chớp tắt', () => {
    // 80ms ≈ 5 khung ở 60fps. Dưới mức đó thì dáng chỉ loé qua, mắt không kịp
    // đọc — đúng cái lỗi của cặp số cũ 120/170 (chỉ còn 50ms).
    const nhìn_rõ = HIT_FEEDBACK.hurtMs - HIT_FEEDBACK.flashMs;
    expect(nhìn_rõ).toBeGreaterThanOrEqual(80);
  });

  it('dáng co rúm giữ lâu hơn mọi mức khựng hình', () => {
    // Khựng hình hết trước thì quái mới bật ra có lực; dáng phải còn sau đó.
    const khựng_lâu_nhất = Math.max(...Object.values(JUICE.hitstopMs));
    expect(HIT_FEEDBACK.hurtMs).toBeGreaterThan(khựng_lâu_nhất);
  });

  it('bật ngược đủ mạnh để tách quái khỏi người chơi, nhưng không văng cả màn', () => {
    expect(HIT_FEEDBACK.knockbackX).toBeGreaterThanOrEqual(40);
    expect(HIT_FEEDBACK.knockbackX).toBeLessThanOrEqual(200);
  });

  it.each(Object.entries(HIT_FEEDBACK))('%s là số dương hữu hạn', (_tên, giá_trị) => {
    expect(Number.isFinite(giá_trị)).toBe(true);
    expect(giá_trị).toBeGreaterThan(0);
  });
});

describe('mép dưới thế giới', () => {
  it('ngưỡng rơi-khỏi-thế-giới nằm DƯỚI đáy bản đồ, không phải đúng đáy', () => {
    // Bằng 0 thì chỉ cần thân nhân vật nhô qua đáy một pixel là tính rơi, kể
    // cả khi đang đứng trên nền sát mép.
    expect(FELL_OUT_MARGIN).toBeGreaterThan(0);
  });

  it('ngưỡng đủ nhỏ để không phải rơi rất lâu mới được cứu', () => {
    expect(FELL_OUT_MARGIN).toBeLessThanOrEqual(64);
  });
});
