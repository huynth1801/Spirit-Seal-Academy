# Backlog — nợ kỹ thuật

Nguồn: `/build` Giai đoạn 1 (2026-12-29) — CQ Auditor, Test Quality Auditor, và
kiểm thử chạy thật trong Chrome headless.

Trạng thái: OPEN | FIXED | WONTFIX. Độ tin: cao / vừa / thấp (đã kiểm chứng ra sao).

---

## Đã sửa trong Giai đoạn 1 (giữ lại để tra cứu)

| ID | Việc | Kiểm chứng |
|---|---|---|
| B-01 | Một nhát đánh trúng 8 lần (hitbox bật 140-200ms, không có sổ ghi) | Đo trong trình duyệt: 1 nhát → 8 lần ăn sát thương. Sau sửa: đúng 1 |
| B-02 | Giáp trừ thẳng làm nhát mạnh nhất (14) chạm def 14 còn 1 máu → boss cần 217 chuỗi | Tính tay + test `damage.test.ts` |
| B-03 | Hằng số combat lệch tài liệu (8/8/14 vs 12/14/22), thiếu khoá 0,5s sau nhát 3 | `combo.test.ts` giờ đọc thẳng `docs/02` |
| B-04 | Bắt được quái nhưng không vào đội (`recruitCompanion` không ai gọi) | Chạy thật: `party.length` 0 → 1 |
| B-05 | Ngọc bị trừ cả khi cú bắt bị CHẶN | Chạy thật: 3 → 3 khi bị chặn |
| B-06 | Boss không rơi nguyên liệu | Chạy thật: `manh_hoa`, `da_nang_cap` đã vào kho |
| B-07 | Phi tiêu thu hồi vẫn là vùng sát thương vô hình (`body.enable` còn bật) | Đọc mã Phaser: va chạm xét `enable`, không xét `active` |
| B-08 | `BRANCH_VERBS[verb]` moi được hàm từ prototype ("constructor") → hỏng save | Đọc mã; sửa bằng `Object.hasOwn` |
| B-09 | `nextInt(n)` với n > 2^32 quay vô tận (limit = 0) | Đọc mã; đã chặn + test |
| B-10 | Lưu hỏng im lặng — người chơi mất cả buổi mà không biết | Giờ có toast + giữ bản sao bản lưu hỏng |
| B-11 | `Juice.reset()` nổ lúc SHUTDOWN làm hỏng chuyển scene | Chạy thật: Hub → Rừng từng ném lỗi |
| B-12 | `scene.restart()` cộng dồn state (2 cột ấn thành 4 sau một lần chết) | Chạy thật sau khi gục |
| B-13 | `JustDown` đọc hai lần/frame (Space vừa là Nhảy vừa là "tiếp thoại") | Đọc mã Phaser; cờ bị tiêu thụ ở lần đọc đầu |
| B-14 | HUD hiện ID thô `break_seal_pillars` thay vì tiếng Việt | Thấy trong ảnh chụp màn hình |
| B-15 | Boss đang choáng vẫn chém trúng | Đọc mã: choáng đóng băng `think()` nhưng nhát treo vẫn sống |

---

## OPEN — cần làm

### Ưu tiên cao

*(trống — toàn bộ đã đóng, xem mục "Đã đóng trong lượt dọn lỗi" bên dưới)*


### Ưu tiên vừa

| ID | Việc | Tin |
|---|---|---|
| B-34 | `BP_ONE` (damage.ts) trùng `BP` (types.ts); `TILE` trùng `TILE_SIZE` | cao |
| B-35 | Camera để lộ ~1/3 màn hình là đất trơn ở đáy map (map cao 20 ô, nền ở ô 14) | cao (ảnh chụp) |
| B-36 | `main.ts` phơi `window.__game` ở mọi bản build — tiện cho kiểm thử, nhưng nên giới hạn theo biến môi trường | cao |

### Nợ test (từ Test Quality Auditor)

| ID | Việc | Tin |
|---|---|---|
| B-40 | `bossPattern.test.ts` dùng bản sao cấu hình `LANG_AM` → đổi `openingMs` thật không test nào đỏ. Áp mẫu "test đối chiếu tài liệu" như `combo.test.ts` vừa làm | cao |
| B-41 | `schema.test.ts` không có test TỪ CHỐI nào cho `ElementInfo`, `Character`, `DialogueChoice`, và nhiều trường của monster | cao |
| B-42 | `load.test.ts` chưa phủ nhánh `parseOrThrow` thất bại và `sceneId` trùng — đó là việc chính của module | cao |
| B-43 | `save.test.ts` chưa test từ chối theo từng trường (`runSeed`, `playerLevel`, `instanceId`…), chưa round-trip `nickname: null` | cao |
| B-44 | Vài `it()` chỉ có `toBeDefined()` làm khẳng định duy nhất (`schema.test.ts`, `load.test.ts`) — đổi sang so danh sách thiếu với `[]` | cao |
| B-45 | `dialogue.test.ts`: chưa phủ `choose` trên scene đã kết thúc, `choices: []`, và `MAX_STEPS` dùng `>` hay `>=` | vừa |
| B-46 | `events.test.ts`: chưa phủ `unlock_map` thiếu target, `boss_reveal`, `send_to_stable` (dữ liệu thật có dùng) | vừa |
| B-47 | Chưa cài `@vitest/coverage-v8` — chưa có số liệu độ phủ thật, mọi phân tích nhánh đang làm bằng tay | cao |
| B-48 | Lớp `src/game/**` chưa có unit test nào. Ứng viên nên tách sang `src/rules/`: luật ném ngọc, nhịp nhảy (coyote/buffer/short-hop), máy trạng thái Cuồng Thử, bộ đếm trạng thái (choáng/chậm/nổi giận) | cao |

### Ưu tiên thấp

| ID | Việc |
|---|---|
| B-50 | Mã chết: `clearSave`, `isDashing`, `maxPlayerHp`, các type guard `is*Id`, `asBp` |
| B-51 | Sự kiện phát ra mà không ai nghe: `boss-opening`, `cage-opened`. (`combo-swing` nay đã có người nghe — nó phát tiếng chém) |
| B-52 | Hàm quá dài: `Hud` constructor (~60 dòng), `throwGem`, `events.applyOne` |
| B-53 | `Hud.ts` lặp chuỗi `setOrigin/setScrollFactor/setDepth` 8 lần — tách helper `pin()` |
| B-54 | `id` quái trùng trong `monsters.json` sẽ ghi đè im lặng lúc nạp |
| B-55 | `objects.ts`: `objectgroup` sai cấu trúc ném `ZodError` thô thay vì `LevelDataError` |
| B-56 | Nâng TypeScript 6 → 7 khi `typescript-eslint` mở peer range; Vitest 4 → 5 khi npm được cập nhật |

---

## Đã đóng trong lượt dọn lỗi (2026-12-29)

Tất cả đều được XÁC MINH LẠI trong trình duyệt trước khi sửa — phần lớn backlog
ghi "tin: cao (đọc mã)", mà mã đã đổi nhiều kể từ lúc ghi.

| ID | Đã làm gì | Nghiệm thu |
|---|---|---|
| B-20 | Rương ghi vào `seen` theo khoá `chest:<map>:<tên>`; `spawnBoss` đọc `clearedBoss`; màn đã `rescued` thì lồng mở sẵn | Mở rương rồi nạp lại: kho 2 → 2, không rương, không boss, lồng mở |
| B-21 | `playScene` xếp hàng đợi (trần 4) thay vì lặng lẽ vứt; chiếu xong cảnh này thì rút cảnh kế | Cảnh bị hoãn: callback chạy đúng 1 lần, hàng đợi về 0 |
| B-22 | Thoại mở thì `physics.world.pause()`, đóng thì `resume()`, có cờ chống phát sự kiện mỗi khung | Quái ghim sát người chơi suốt 900ms thoại: máu 88 → 88 |
| B-23 | Thêm `runAttempt` vào `GameState` (`.catch(0)` cho bản lưu cũ); RNG fork theo `rngLabel(state, mapId)` | 3 lần vào màn cho 3 chuỗi khác nhau đôi một; cùng state vẫn tất định |
| B-24 | Quái gắn `wave: 2` trong map nằm chờ; `spawn_wave` thả ra, `boss_start` gọi `spawnBoss` | Trước: 2 chờ / 5 trong màn. Sau trigger: 0 chờ / 7 trong màn |
| B-30 | Đang dựng khiên thì chỉ quay lại sau `GUARD.turnDelayMs` = 600ms đứng sau lưng | Vòng ra sau: hướng giữ nguyên; chờ quá 600ms: đổi hướng |
| B-31 | `minChargeMs` 400 → 800 đúng docs/02 §3.1; hồi chiêu dời xuống SAU nhánh "giữ quá ngắn" | Chạm tay 120ms: không nổ, hồi chiêu còn 0ms |
| B-33 | `dataConsistency.test.ts` khoá `BASE_BP`/`GEM_BP` với `data/monsters.json` | Lệch một con số là test đỏ |

Chốt chặn lâu dài: `tests/e2e/suites/progression.mjs` (18 mục) + `src/rules/runAttempt.test.ts`
+ `src/game/chargeSeal.test.ts` + `src/rules/dataConsistency.test.ts`.

**B-33 ĐÃ SỬA GỐC (2026-12-29, Khối A).** `data/skills.json` giờ làm chủ bảng
Mảnh hệ, và `src/rules/skills.ts` nhận bảng node qua tham số thay vì chép cứng —
đúng mẫu "dữ liệu làm chủ, luật nhận vào". Phần `capture.ts` vẫn còn bảng chép
cứng, chuyển nốt khi đụng tới công thức bắt lần sau.

**Ghi chú cũ, giữ lại để đối chiếu:** Sửa gốc là để `data/monsters.json` làm chủ
và truyền số vào `CaptureInput`, đúng tinh thần "dữ liệu tách khỏi code"
(docs/00 §3.3). Nên làm cùng lúc dựng cây kỹ năng (Khối A), khi đã có đường ống
nạp dữ liệu tử tế.

### Mới phát hiện, CẦN NGƯỜI QUYẾT

| Việc | Vì sao không tự sửa |
|---|---|
| docs/02 ghi Nén Ấn gây "Choáng `1s`" còn code để `stunMsAtMax: 1200` | Lệch MÔ HÌNH chứ không phải lệch con số: tài liệu nói choáng ở mức giữ chuẩn, code dốc tuyến tính từ 0 (mốc tối thiểu) lên `stunMsAtMax` (mốc quá tay). Chọn mô hình nào là quyết định thiết kế |
| `MAP_IDS` và thoại Màn 1 vẫn dùng `map2_vach_da`, trong khi Map 2 nay là "Nóc Phố Cổ" | Đổi tên là đổi khoá trong bản lưu → cần migration. Hợp lý nhất là làm lúc dựng Map 2 (Khối C), không phải bây giờ |

---

## WONTFIX / đã bác bỏ

| Việc bị nêu | Vì sao bác |
|---|---|
| "Rơi xuống hố không bao giờ trừ máu" (CQ Auditor) | **Chạy thật thấy có trừ**: 100 → 88, đúng `FALL_DAMAGE = 12`, và có hồi sinh về chỗ an toàn |
| "Bấm Xuống+Nhảy lọt qua nền cứng" (CQ Auditor) | **Không tái hiện được**: thả trên nền đặc, `y` không đổi, máu không đổi |
| "Thoại Map 1 mở lại liên tục" (tôi ghi trong lượt làm âm thanh) | **Chẩn đoán sai của tôi**: đo lại thì `isOpen=false` sau khi đọc hết và giữ nguyên sau 4s, ở cả hai màn. `tickIntro` đã có cờ `introPlayed`, Hub đã guard bằng `hasSeen`. Thứ nhìn thấy chỉ là cảnh nhập môn dài đang chạy dở |

## Đã đóng trong lượt Hỏa Phản + Gắn Bó (2026-12-29)

- **B-32 ĐÓNG** — `rules/bond.ts` đã được `src/game/` gọi: hạ Elite +5, qua màn
  +2, gục ngã −3. `GameState.bondLedger` giữ hạn ngạch, Zod `.catch({})` để bản
  lưu cũ không bị coi là hỏng.
- **MỚI, đã sửa** — thanh máu boss bật lên ngay khi phá cột ấn 2 (x=1952) trong
  khi boss spawn ở x=2560: người chơi nhìn thanh máu của thứ cách hơn một màn
  hình. Nay chỉ hiện khi boss nằm trong khung camera. Tìm ra bằng ảnh chụp e2e,
  không phải bằng đọc mã.
- **MỚI, đã sửa** — `ForestScene` vượt 300 dòng sau khi thêm Hỏa Phản → tách
  luồng ném ngọc sang `entities/gemCapture.ts` (ForestScene còn 279).

## Ghi chú về giàn đo e2e

Hai lần "hỏng" đầu tiên của bộ Hỏa Phản là lỗi của BÀI KIỂM, không phải của game:
1. Quái mồi ghim sát người chơi gây sát thương chạm liên tục → i-frame gần như
   vĩnh viễn → mọi đòn đo bị nuốt. Phải tắt `contactDamage` trong giàn đo.
2. Ảnh minh hoạ chèn giữa bài đã đánh chết nhân vật, kéo đổ mọi mục sau. Khối
   chụp ảnh nay nằm cuối và tự đặt lại trạng thái sạch.
Bài học: giàn đo can thiệp vào thế giới game thì phải tự chịu trách nhiệm dọn.
