# 00 — Master Plan

> Game casual đi cảnh ngang phong cách **Ninja School**: học viện ninja, 3 hệ phái,
> giải cứu tiền bối, thu phục & nuôi quái đồng hành.
> Nền tảng: web — **Phaser 4 + TypeScript + Vite**, deploy Cloudflare Pages.
> Lý do chọn & kiến trúc chi tiết: [06-cong-nghe.md](./06-cong-nghe.md)

Tài liệu liên quan: [cốt truyện](./01-cot-truyen.md) · [gameplay](./02-gameplay.md) ·
[màn chơi](./03-man-choi.md) · [hội thoại](./04-hoi-thoai.md) · [bảng nội dung](./05-bang-noi-dung.md)

---

## 1. Ba trụ cột thiết kế

| # | Trụ cột | Nghĩa là gì | Hệ quả lên mọi quyết định |
|---|---|---|---|
| P1 | **Mỗi lần cứu người = mở một cách chơi mới** | Không trao kiếm +10, mà trao *động từ* mới: phản công, lướt, nén ấn | Không thêm tính năng nào mà không gắn vào một màn giải cứu |
| P2 | **Quái là bạn đồng hành, không phải túi máu** | Bắt quái = rửa Ám Khí, không phải xích lại. Bond là xây lại lòng tin | Không có cơ chế phạt nặng; Bond tụt nhưng **không tụt qua mốc đã đạt** |
| P3 | **Casual 3–5 phút nhưng không nhạt** | Một lượt chơi gọn, nhưng mỗi lượt phải có 1 quyết định đáng nhớ | Telegraph rõ, hitstop đã tay, không cày lặp vô nghĩa |

**Câu một dòng:** *Một đứa trẻ không môn phái học cả ba hệ để cứu những người đã dạy nó —
và phát hiện mình đang đi đúng con đường đã huỷ hoại Tổ Sư.*

---

## 2. Vòng lặp cốt lõi (session 3–5 phút)

```
        ┌──────────────── Hub: Trường Học (Map 0) ────────────────┐
        │  Nhận nhiệm vụ · Nâng skill · Xếp đội (≤2 quái)         │
        │  Lò Rèn (M1) · Bãi Thả Diều (M2) · Lò Luyện Ấn (M3)     │
        └───────────────────────┬─────────────────────────────────┘
                                ▼
          ┌───────── Map Farm: đi cảnh, tile 16×16 ─────────┐
          │  Hạ quái → làm suy yếu → ném ngọc → bắt         │
          │  Nhặt Mảnh hệ + Đá Nâng Cấp                     │
          └──────────────────────┬──────────────────────────┘
                                 ▼
          ┌───────── Màn Giải Cứu / Boss (cốt truyện) ──────┐
          │  Hook 20s → cơ chế môi trường 60–90s            │
          │  → mini-boss telegraph → cứu + MỞ KHOÁ          │
          └──────────────────────┬──────────────────────────┘
                                 ▼
          ┌───────── Hồi lưu ───────────────────────────────┐
          │  Map đổi trạng thái (NPC mới, Elite spawn)      │
          │  Cho quái ăn → Bond → Tiến hoá → tái đấu Boss   │
          └──────────────────────┬──────────────────────────┘
                                 └────────► quay lại Hub
```

**Điều khiến vòng lặp này không nhàm:** map cũ *đổi* sau mỗi lần cứu người
(`eliteSpawned`, NPC mới, lối tắt mở). Người chơi quay lại Map 1 ở giờ thứ 3
gặp một Map 1 khác, chứ không phải farm lại cái cũ.

---

## 3. Kiến trúc kỹ thuật

```
src/
  sim/              ← TypeScript THUẦN, không import gì từ render
    combat/         ← damage, hitbox, hitstop, trạng thái
    taming/         ← công thức bắt, bond, tiến hoá
    progression/    ← skill tree, map state, save
    rng.ts          ← RNG có seed (bắt buộc — xem §3.2)
  render/           ← Phaser 4: scene, sprite, physics, camera, audio
  data/             ← nạp JSON từ /data
  ui/               ← HUD, menu, hộp thoại
```

> ⚠️ Ranh giới `sim/` được **kẻ lại cho chính xác** ở [06-cong-nghe.md](./06-cong-nghe.md):
> `rules/` (TS thuần, test headless) giữ *luật chơi*; `game/` để Phaser lo *chuyển động*.
> Tách cả physics khỏi framework là chống lại framework.

### 3.1 Vì sao tách `sim/` khỏi render
- Test được toàn bộ luật chơi bằng unit test, không cần dựng canvas.
- Đổi/nâng cấp lớp render không đụng một dòng luật chơi.
- Replay/bug-report: chỉ cần lưu seed + chuỗi input là tái hiện được y hệt.

### 3.2 Hai quy ước bắt buộc trong `sim/`
1. **RNG phải có seed.** Không `Math.random()` ở bất kỳ đâu trong `sim/`.
   Dùng một PRNG (mulberry32/xorshift) khởi tạo từ `runSeed`. Nếu không,
   không thể tái hiện bug "bắt hụt 5 lần liên tiếp" mà người chơi báo.
2. **Xác suất tính bằng basis point (phần vạn, 0–10000), không dùng float.**
   `0.55 * 1.96 * 1.30` cho kết quả khác nhau giữa các máy ở chữ số cuối;
   số nguyên thì không. Chi tiết: [gameplay §4.2](./02-gameplay.md).

### 3.3 Dữ liệu tách khỏi code
Mọi thứ *nội dung* nằm trong `/data/*.json`, không hardcode trong TS:
`characters.json`, `monsters.json`, `dialogue/*.json`.
Sửa thoại / cân bằng số không cần build lại logic, và dịch được sang ngôn ngữ khác.

Validator: `python3 tools/validate-dialogue.py data` — kiểm tra trần 18 từ,
`nextId` trỏ đúng, `speaker` tồn tại, scene thoát được. **Chạy trong pre-commit.**

---

## 4. Chuẩn asset & map

| Hạng mục | Chuẩn chốt |
|---|---|
| Tile | `16×16` px (native của asset), dựng bằng Tiled, xuất JSON — [vì sao không phải 32px](./06-cong-nghe.md) |
| Canvas logic | `480×270`, phóng integer scale ×2/×3/×4 |
| Sprite player | `Idle`, `Run`, `Jump`, `Fall`, `Attack1-3`, `AirAttack`, `Charge`, `Hurt`, `Dead` |
| Sprite quái | `Walk`, `Attack`, `Telegraph`, `Hurt`, `Die` |
| Bục | Bục gỗ = xuyên được (nhảy + ↓ để tụt); bục đá = đặc |
| Map state | `unlocked`, `rescued`, `clearedBoss`, `eliteSpawned` — lưu riêng từng map |
| Màu hệ | Hỏa `#FF6B3D` · Phong `#5BD6A8` · Lôi `#9B6BFF` · Ám `#6E6A8A` |

### Asset đã có trong repo → dùng vào đâu
Chi tiết bảng mapping đầy đủ: [`assets/README.md`](../assets/README.md).
Tóm tắt cho Giai đoạn 1:

| Cần | Lấy từ |
|---|---|
| Tileset + quái + player pixel | `assets/ninja-adventure-pack/art-by-pixelboy-aaa/` |
| Map rừng đi cảnh | `assets/environment/sunnyland-forest/` |
| Nền parallax 4 lớp | `assets/environment/parallax-background-forest-pixel-art/` |
| Tre / mái Á Đông | `assets/environment/bamboo-silhouette/`, `chinese-roof/` |
| VFX chém + 3 hệ | `assets/vfx/` (xem bảng hệ phái trong assets/README.md) |
| SFX + nhạc | `assets/sfx/`, `assets/music/` |
| Font có katakana | `assets/ui-font/digital-jots-5x5-pixel-font-with-katakana/` |

> ⚠️ Asset trong repo có **2 phong cách không trộn được** (pixel vs HD/vector).
> Giai đoạn 1 chốt **pixel art**. Lý do và bảng so sánh: `assets/README.md`.

---

## 5. Lộ trình

### Giai đoạn 1 — MVP chơi được
**Mục tiêu:** chứng minh vòng lặp cốt lõi vui, bằng một lát cắt dọc đầy đủ.

- [x] Khung tách biệt `src/rules/` (TS thuần) + `src/game/` (Phaser), RNG có seed
      *(đặt tên `rules/` + `game/` thay cho `sim/` + `render/`)*
- [x] Map 0 (Trường Học) + Map 1 (Rừng Tập Sự)
- [x] Player: chạy, nhảy, tụt bục, combo 3 nhát, phi tiêu, nén Ấn
- [x] Juice: hitstop 50ms, screen shake, số sát thương nổi
- [x] Màn 1 trọn vẹn: hook → phá 2 cột → Lang Ám → cứu Hỏa Lang
- [x] 1 loại quái bắt được (`cuong_thu`) + công thức bắt + Bond cơ bản
- [x] Hỏa Phản (node H1) — cửa sổ đỡ 0,18s, phản lại gấp đôi
- [x] Hệ thống hộp thoại đọc từ `data/dialogue/*.json`
- [x] Save/load `localStorage`

**Tiêu chí xong:** người lạ chơi 5 phút, cứu được Hỏa Lang, bắt được 1 con,
và **nói được** phản công Hỏa Phản làm gì mà không cần hỏi.

### Giai đoạn 2 — Chiều sâu hệ phái
- [ ] 3 nhánh skill đầy đủ (Hỏa/Phong/Lôi), 6 node mỗi nhánh
- [ ] Tint theo hệ + VFX riêng từng hệ
- [ ] Map 2 (Nóc Phố Cổ — bay nhảy giữa mái nhà cổ) + cơ chế luồng gió
- [ ] Màn 2 trọn vẹn → cứu Phong Diệp, mở lướt né
- [ ] Trạng thái Choáng / Làm chậm — nối vào công thức bắt

### Giai đoạn 3 — Thu phục & tiến hoá
- [ ] 3 vai trò đồng hành (Tank / Công kích / Hỗ trợ) + Đòn Cộng Hưởng
- [ ] Bond 4 mốc đầy đủ + Tiến hoá 2 nhánh (Cương / Linh)
- [ ] Map 3 (Mật Thất Cổ) + Màn 3, Map 4 (Đỉnh Phong Ấn) + Boss 2 pha
- [ ] Sổ Tay Anh Hùng & Quái Thú, Thức Tỉnh, Tái đấu Elite
- [ ] Deploy Cloudflare Pages

---

## 6. Rủi ro đã thấy trước

| Rủi ro | Dấu hiệu sớm | Cách chặn |
|---|---|---|
| Lệch style asset | Sprite HD đứng cạnh tile 32px | Chốt pixel art ở Giai đoạn 1, không ngoại lệ |
| Bắt quái thành việc vặt | Người chơi bắt 1 con rồi không bắt nữa | Bond phải cho quyền lợi *gameplay*, không phải chỉ số suông |
| Màn giải cứu giống nhau | 4 màn đều "đánh quái rồi phá lồng" | Mỗi màn 1 **động từ môi trường** khác: phá / leo-bật / dụ-sét / phá-ấn-sau-lưng |
| Thoại dài làm nản | Người chơi bấm Skip từ màn 1 | Trần 18 từ/bong bóng, validator chặn tự động |
| Float drift trong tỉ lệ bắt | Bug "cùng điều kiện khác kết quả" | Basis point + RNG seed (§3.2) |
