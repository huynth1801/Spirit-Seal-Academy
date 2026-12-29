# 03 — Màn chơi (Beat Sheet)

Mỗi màn cốt truyện theo khung 4 nhịp: **Hook 15–20s → Nhịp giữa 60–90s →
Cao trào → Giải cứu 20–30s**. Tổng mỗi màn: **3–5 phút**.

Nguyên tắc chống lặp: **mỗi màn một động từ môi trường khác nhau.**

| Màn | Động từ môi trường |
|---|---|
| 1 | **Phá** — đập 2 cột ấn, địa hình tĩnh |
| 2 | **Leo & bật** — nương luồng gió theo nhịp, nhảy giữa các mái nhà cổ |
| 3 | **Dụ** — không đánh trực diện, để quái hứng sét thay mình |
| 4 | **Phá sau lưng** — mục tiêu di chuyển, có đồng minh giữ chân |

---

## Map 0 — Trường Học (Hub)

| | |
|---|---|
| Loại | Hub, không chiến đấu |
| Kích thước | 3 màn hình ngang, 1 tầng hậu viện |
| Asset | `ninja-adventure-pack/art-by-pixelboy-aaa/graphics/tilemap/` + `environment/chinese-roof/` + `bamboo-silhouette/` |
| Nhạc | `music/hot-springs-town/` |

**Khu chức năng** (mở dần theo tiến độ):

| Khu | Mở khi | Dùng để |
|---|---|---|
| Sân chính | Từ đầu | Nhận nhiệm vụ, nói chuyện Tĩnh Trúc |
| Chuồng & Sân Tập | Từ đầu | Xem quái, cho ăn, xếp đội, đổi tên |
| Bảng Nhiệm Vụ | Từ đầu | Chọn map, xem trạng thái từng map |
| **Lò Rèn** | Cứu Hỏa Lang | Nâng cấp vũ khí, mở node Hỏa Bậc 2 |
| **Bãi Thả Diều** | Cứu Phong Diệp | Tập cơ động; quái bay bắt dễ hơn sau khi tập |
| **Lò Luyện Ấn** | Cứu Lôi Vân | Chế Ngọc Tinh Anh & Ấn Phong Hệ |
| **Sổ Tay Anh Hùng / Quái Thú** | Sau Màn 4 | Sưu tầm, tái đấu Elite |

Khu tutorial (sân tập nhỏ, bục gỗ + 3 bù nhìn) dùng để chạy 10 bark hướng dẫn
trong `data/dialogue/act0-hub-tutorial.json` — không bao giờ ép, chỉ hiện khi
người chơi chạm vật thể tương ứng.

---

## Map 1 — Rừng Tập Sự *(Màn 1: cứu Hỏa Lang)*

| | |
|---|---|
| Thời lượng | 3–4 phút |
| Mục tiêu HUD | **Phá 2 Cột Phong Ấn** |
| Quái | `cuong_thu`, `truc_linh`, `diem_huynh` (Tinh Anh) |
| Mini-boss | `lang_am` — Dư Ảnh của Hỏa Lang |
| Asset | `environment/sunnyland-forest/` + parallax 4 lớp + `vfx/animated-fire/` |
| Nhạc | `music/treacherous-path-loop/` → `looping-japanese-fight-track/` khi boss |

### Nhịp
```
0:00  HOOK — khói đỏ dưới thung, Hỏa Lang hét "ĐỪNG XUỐNG!"
      → objective_set:break_seal_pillars            [act1-rung-tap-su.json]

0:20  Đoạn 1 — mặt phẳng, 3 Cuồng Thử. Dạy combo + telegraph "rùng mình"
0:50  CỘT ẤN 1 — đập 3 nhát. Vỡ → spawn_wave:forest_wave_2
      → Hỏa Lang: "ấn gãy thì quái tỉnh"            [act1-...-mid.json]
      → Tiểu Mễ gợi ý bắt Cuồng Thử (lần ném ngọc đầu tiên của game)

1:20  Đoạn 2 — bục gỗ 3 tầng, Trúc Linh chắn đường (dạy đỡ ≠ né)
1:50  Nhánh phụ: rương ẩn sau thác lá — 1 Đá Nâng Cấp (thưởng tò mò, không bắt buộc)
2:10  CỘT ẤN 2 — có Diệm Huỳnh bay quấy. Vỡ → lồng tắt

2:30  CAO TRÀO — Lang Ám nhảy ra                    [act1-...-boss.json]
      Hỏa Lang tự khai: "ta hay hụt nhịp sau nhát thứ ba"
      → đánh: đếm 3 nhát vuốt → cửa sổ hở 0.6s → phản công

3:20  GIẢI CỨU                                       [act1-...-rescue.json]
      unlock_skill_branch_fire · unlock_feature:forge · unlock_map:map2_vach_da
```

### Bài học thiết kế của màn này
Đây là màn **dạy ngôn ngữ của game**: telegraph có nghĩa là gì, hở sườn là gì,
và lời tiền bối là *thông tin chiến thuật* chứ không phải lời thoại trang trí.
Nếu người chơi hạ Lang Ám mà không hiểu vì sao thắng → màn 1 đã hỏng.

### Sau khi cứu (`rescued = true`)
- Lối tắt mở: ống tre tụt thẳng từ đầu map xuống Cột Ấn 2.
- NPC mới: 2 học viên tập luyện ở đầu map (bark vặt, không nhiệm vụ).
- `eliteSpawned`: `lang_am` quay lại ở dạng Elite sau Màn 4 — **bắt được**.

---

## Map 2 — Nóc Phố Cổ *(Màn 2: cứu Phong Diệp)*

> **Đổi bối cảnh (2026-12-29).** Bản thiết kế đầu đặt Màn 2 ở *Vách Đá Thác Nước*.
> Nay đổi sang **nóc những toà nhà cổ** — người chơi bay nhảy từ mái ngói này sang
> mái ngói khác. **Cốt truyện, nhịp, quái và mini-boss giữ NGUYÊN**: chỉ bối cảnh đổi.
> Lý do: cơ chế luồng gió vốn đã thiết kế sẵn ăn với mái nhà còn tự nhiên hơn vách đá
> (gió lùa giữa các khe nhà), và Vũ Yến — chim én — làm tổ dưới mái hiên là chuyện thật.
> Xem ảnh mô phỏng: `docs/images/map2-mai-nha-mockup.png`.
>
> **ID giữ nguyên `map2_vach_da`.** Nó đã nằm trong `src/rules/progression.ts`,
> 5 file test, `data/monsters.json`, `data/characters.json` và 4 file thoại. Đổi ID
> là sửa rộng mà không đổi được gì khi chơi — ID chỉ là khoá nội bộ, người chơi
> không thấy. Đổi tên hiển thị là đủ.
>
> **CÒN NỢ — 2 lời thoại người chơi NGHE vẫn nói về thác, phải sửa khi dựng Map 2:**
> | File | Dòng hiện tại | Phải thành |
> |---|---|---|
> | `data/dialogue/act1-rung-tap-su-rescue.json` | "Ngươi lên Vách Đá." | "Ngươi lên Phố Cổ." |
> | `data/dialogue/act2-vach-da-mid.json` | "Cái thứ ba nằm sau màn thác." | "Cái thứ ba nằm trong gác chuông." |
>
> Sửa JSON thì phải sửa `docs/04b-kich-ban.md` dòng 102 và 126 cho khớp — hai bên
> đang trùng nhau, cố ý để vậy.

| | |
|---|---|
| Thời lượng | 4–5 phút |
| Mục tiêu HUD | **Kích hoạt 3 Công Tắc Gió** |
| Quái | `phong_dieu`, `thach_hau`, `vu_yen` (Tinh Anh) |
| Mini-boss | `cuong_phong_ung` |
| Asset | `environment/oriental-roof-tiles/` (mái, bục đứng) + `minimalist-chinese-temple-tileset/` (tháp nền, 2 biến thể màu = 2 tầng parallax) + `asian-mountain-forest-bg/` (núi sương, tầng xa nhất) + `vfx/smoke-aura/` |
| Ghi công | **BẮT BUỘC** — 2 trong 3 bộ nền là CC-BY, xem `assets/CREDITS.md` |

### Cơ chế riêng: luồng gió theo nhịp
Luồng khí thổi lên theo chu kỳ **3s bật / 2s tắt**, có chỉ báo hình ảnh
(hạt bụi bay lên) và âm thanh. Nhảy đúng lúc luồng *đang lên* → nhảy cao gấp đôi.

Hệ quả kép: `vu_yen` cũng bay theo luồng này, và **chỉ đứng yên khi gió tắt** —
nên cửa sổ bắt nó trùng với cửa sổ người chơi không nhảy được. Một cơ chế, hai tác dụng.

### Nhịp
```
0:00  HOOK — Phong Diệp từ trên cao, tỉnh bơ         [act2-vach-da.json]
      → objective_set:activate_wind_switches
0:25  Dạy luồng gió: 1 bục không thể tới nếu không canh nhịp
0:55  CÔNG TẮC 1 — Thạch Hầu ném đá cầu vồng (dạy né theo trục dọc)
1:40  CÔNG TẮC 2                                     [act2-...-mid.json]
      → Phong Diệp: "cái thứ ba nằm trong gác chuông — chui qua mái"
      → Tiểu Mễ gợi ý bắt Vũ Yến lúc gió tắt
2:10  Khu GÁC CHUÔNG — chui vào trong mái, tối, parallax đổi lớp,
      2 Phong Diều phục kích   *(thay cho "khu sau thác" của bản cũ)*
2:40  CÔNG TẮC 3 → luồng khí dồn, lồng rung
3:00  CAO TRÀO — Cuồng Phong Ưng                     [act2-...-boss.json]
      bổ nhào ×3 → lần 3 chạm đất 1.2s = cửa sổ duy nhất
3:50  GIẢI CỨU + gieo twist Tổ Sư                    [act2-...-rescue.json]
      unlock_skill_branch_wind · unlock_feature:kite_yard · unlock_map:map3_mat_that
```

> **Chú ý tiết tấu:** đoạn `a2_r05 → a2_r07` là nơi gieo twist. Giữ Phong Diệp
> nói giọng bâng quơ, **không** zoom camera, **không** đổi nhạc. Người chơi lượt đầu
> nên bỏ qua được — và thấy ớn lạnh ở lượt hai.

### Sau khi cứu
- Bãi Thả Diều mở ở Hub.
- Map 1 có luồng gió nhỏ ở vực — mở đường tới 1 rương ẩn trước đó không với tới.
  *(Thưởng người chơi quay lại, đúng trụ cột "map cũ phải đổi".)*

---

## Map 3 — Mật Thất Cổ *(Màn 3: cứu Lôi Vân)*

| | |
|---|---|
| Thời lượng | 4–5 phút |
| Mục tiêu HUD | **Dẫn quái vào 3 Vùng Dẫn Sét** |
| Quái | `loi_thu`, `an_quy`, `tinh_dien_linh` (Hiếm) |
| Mini-boss | `loi_giap_ve` |
| Asset | `environment/ninja-jail-castle-whatever-platformer-tiles/` + `lpc-bamboo-cave-rocks-misc-objects/` + `vfx/lightning-effect/`, `plasma-electric-effect-animations/` |
| Nhạc | `music/tyhosiasian/` |

### Cơ chế riêng: dụ sét
Ba **Vùng Dẫn Sét** trên trần. Sét đánh xuống **mục tiêu dẫn điện gần nhất**
trong vùng, mỗi `4s`. Người chơi cũng dẫn điện.

Cách chơi: đứng trong vùng cho quái bám theo → **bước ra** → sét chọn nó.
Đây là màn duy nhất mà **đánh trực diện là sai**.

> Đây là cơ chế mang chủ đề: Lôi Vân đã phạm đúng lỗi này — để thứ khác
> hứng đòn thay mình. Người chơi phải làm lại hành động đó để cứu ông.
> Không nhân vật nào nói ra điều này. Đó là chủ ý.

### Nhịp
```
0:00  HOOK — Lôi Vân: "cái lồng này là ta tự dựng"   [act3-mat-that.json]
      a3_04 "Nó vẫn chết." đứng riêng 1 bong bóng, lặng 1.2s
      → objective_set:lure_to_conduits
0:30  VÙNG 1 — chỉ có Lôi Thử (dễ, dạy cơ chế dụ)
1:10  Ấn Quỷ dựng khiên ấn — chỉ Nén Ấn hoặc nhánh Cương phá được
      (người chơi chưa có Nén Ấn → phải dùng quái Tank, dạy giá trị đồng hành)
1:40  VÙNG 2                                          [act3-...-mid.json]
      → Lôi Vân dạy "sét đi chỗ dễ nhất"
      → Tiểu Mễ cảnh báo Tĩnh Điện Linh tàng hình (chỉ hiện trong vùng sét)
2:20  Hành lang hẹp — 3 Ấn Quỷ + 2 Lôi Thử, phải dụ theo thứ tự
2:50  VÙNG 3 → ấn mỏng, lồng nứt
3:10  CAO TRÀO — Lôi Giáp Vệ                          [act3-...-boss.json]
      nén sét 1.5s → phóng → giáp nứt 2.5s = cửa sổ duy nhất
      "Đợi. Đừng tham. Ta tham nên mới ngồi trong cái lồng này."
4:00  GIẢI CỨU — "Em chỉ mở cửa. Thầy tự bước ra."    [act3-...-rescue.json]
      unlock_skill_branch_thunder · unlock_feature:seal_forge
      unlock_taming:thunder · unlock_map:map4_dinh_phong_an
```

### Sau khi cứu
- Lò Luyện Ấn mở → chế được **Ngọc Tinh Anh** và **Ấn Phong Hệ**.
  Đây là lúc tỉ lệ bắt quái Hiếm nhảy từ `~20%` lên `~50%`
  *(xem [bảng §4.3](./02-gameplay.md))* — cảm giác "giờ mình mới thật sự sưu tầm được".

---

## Map 4 — Đỉnh Phong Ấn *(Màn 4: Boss cuối)*

| | |
|---|---|
| Thời lượng | 5–6 phút |
| Mục tiêu HUD | Pha 1: sống sót · Pha 2: **Phá 3 Ấn Sau Lưng** |
| Boss | `da_anh_boss` — 2 pha |
| Asset | `environment/japanese-style-simple-backgrounds/` + `vfx/animated-transitions-pack/`, `2d-spell-effects/` |

### Pha 1 — "nhận ra từng người"
Dạ Ảnh sao chép **lần lượt** moveset của ba tiền bối, mỗi bộ `25s`:

| Giai đoạn | Sao chép | Người chơi phải dùng |
|---|---|---|
| 0–25s | Hỏa Lang — combo 3 nhát, hở sau nhát 3 | Phản công (H1) |
| 25–50s | Phong Diệp — bổ nhào ×3, phi tiêu | Lướt né (P1) |
| 50–75s | Lôi Vân — nén sét, giáp nứt sau phóng | Chờ cửa sổ (L1) |

Pha 1 là **bài kiểm tra cả ba động từ** đã học. Người chơi thiếu nhánh nào sẽ
chật vật ở đúng giai đoạn đó — nhưng không chết, vì mỗi giai đoạn vẫn hạ được
bằng cách thô sơ, chỉ lâu hơn.

### Pha 2 — "phá sau lưng"
```
a4_p01 → Dạ Ảnh trộn cả ba moveset, không còn chu kỳ đoán được
a4_p03 → Tĩnh Trúc giữ chân: tạo cửa sổ 4s mỗi 20s
         → trong cửa sổ đó, 3 ấn sau lưng Boss lộ ra
         → phá đủ 3 (mỗi ấn ~3 nhát hoặc 1 Nén Ấn cấp 3)
a4_p04 → "Ta giữ chân. Em đánh. Đừng quay lại nhìn ta."
a4_p05 → người chơi: "Em không hứa."
```

Thiết kế cửa sổ `4s/20s` buộc người chơi phải **tin đồng minh** và **chọn thời điểm** —
hai thứ mà Dạ Ảnh không bao giờ làm được.

### Kết
`act4-dinh-phong-an-ending.json` — 13 node, có **1 lựa chọn 3 nhánh** ở `a4_e04`.
Lựa chọn chỉ đổi **một câu đáp của Dạ Ảnh và tint hậu cảnh**, không rẽ nhánh kết.
Game casual: không phạt người chơi vì chọn sai, chỉ cho họ một giọng nói.

Mở khoá: `awakening` · `elite_rematch` · `hero_codex`

---

## Map Farm (không cốt truyện)

Sau mỗi màn cốt truyện, map tương ứng chuyển sang **chế độ farm**:
- Quái respawn theo wave, có `eliteSpawned` với tỉ lệ `12%`/lượt vào.
- Nhiệm vụ phụ xoay vòng: "bắt 3 con hệ X", "hạ Elite không trúng đòn", "nhặt 10 Mảnh".
- **Không** có thoại cốt truyện — chỉ bark hệ thống (`systemic.json`).

Trạng thái lưu riêng từng map:
```ts
interface MapState {
  unlocked: boolean;
  rescued: boolean;       // đã cứu tiền bối → đổi địa hình, NPC, lối tắt
  clearedBoss: boolean;
  eliteSpawned: boolean;
}
```
