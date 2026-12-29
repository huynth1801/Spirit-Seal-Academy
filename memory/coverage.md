# Độ phủ test — Giai đoạn 1

Cập nhật 2026-12-29, nguồn `build/phase-3`. **Chưa cài `@vitest/coverage-v8`** →
cột "phủ" là đánh giá bằng tay theo nhánh, không phải số đo. Xem B-47 ở backlog.

408 test / 13 file, tất cả xanh.

## `src/rules/` — luật chơi (TS thuần, test headless)

| File | Test | Trạng thái | Ghi chú |
|---|---|---|---|
| `rng.ts` | 20 | COVERED | Có test tính chất chống lệch modulo; chưa có chuỗi vàng (golden sequence) |
| `capture.ts` | 45 | COVERED | Tỉ lệ đối chiếu bảng docs/02 §4.3 |
| `bond.ts` | 48 | COVERED | **Nhưng game chưa gọi tới** — xem B-32 |
| `progression.ts` | 37 | COVERED | |
| `events.ts` | 30 | PARTIAL | Thiếu: `unlock_map` không target, `boss_reveal`, `send_to_stable` (B-46) |
| `dialogue.ts` | 42 | PARTIAL | Chạy hết 18 scene thật; thiếu vài nhánh biên (B-45) |
| `save.ts` | 25 | PARTIAL | Thiếu test từ chối theo từng trường (B-43) |
| `bossPattern.ts` | 17 | PARTIAL | Dùng bản sao cấu hình → đổi hằng thật không đỏ (B-40) |
| `combo.ts` | 26 | COVERED | Có test chốt code khớp `docs/02 §2.1` |
| `damage.ts` | 19 | COVERED | Oracle tính tay từ đặc tả "giáp theo tỉ lệ" |

## `src/data/`

| File | Test | Trạng thái | Ghi chú |
|---|---|---|---|
| `schema.ts` | 53 | PARTIAL | Validate toàn bộ nội dung thật; thiếu test TỪ CHỐI cho nhiều schema (B-41) |
| `load.ts` | 23 | PARTIAL | Thiếu nhánh thất bại của `parseOrThrow` (B-42) |

## `src/game/` — lớp Phaser

| Phạm vi | Trạng thái | Kiểm bằng gì |
|---|---|---|
| `level/objects.ts` | COVERED (23 test) | Unit test — là hàm thuần |
| Mọi thứ còn lại | **KHÔNG CÓ UNIT TEST** | Chạy thật trong Chrome headless (Playwright): vào game, qua thoại, chuyển scene, đánh nhau, ném ngọc, phá 2 cột ấn, hạ boss, cứu người — không lỗi console |

Bộ kiểm thử chạy thật nằm ở `tests/e2e/` (`npm run test:e2e`): 50 kiểm tra chia
ba bộ — `suites/smoke.mjs` (vòng chơi cốt lõi), `suites/parry.mjs` (Hỏa Phản,
phần lớn là CA XẤU), `suites/bond.mjs` (Gắn Bó + độ mượt khung hình).
Chạy xong xuất báo cáo HTML kèm ảnh chụp tại `tests/e2e/report/index.html`,
ghi rõ mục nào hỏng và lỗi console ở file:dòng nào.

Ứng viên tách sang `src/rules/` để test được: luật ném ngọc, nhịp nhảy
(coyote / buffer / short-hop), máy trạng thái Cuồng Thử, bộ đếm trạng thái. Xem B-48.
