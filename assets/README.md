# Assets — Ninja School style game

Asset trong thư mục này phần lớn là **CC0 / Public Domain** (dùng thương mại OK,
không cần ghi công). **Ngoại lệ:** vài pack là **CC-BY — bắt buộc ghi công**.
Xem bảng "BẮT BUỘC ghi công" ở cuối `CREDITS.md` để biết chính xác pack nào.
Danh sách đầy đủ + link nguồn: [`CREDITS.md`](./CREDITS.md),
dạng máy đọc: [`asset-index.json`](./asset-index.json).

Mở [`preview.html`](./preview.html) trong trình duyệt để xem toàn bộ ảnh theo nhóm.

---

## ⚠️ Chốt style trước khi ráp — có 2 "track" không trộn được

Pack tải về rơi vào 2 phong cách rất khác nhau. **Chọn 1**, đừng trộn:

### Track A — Pixel art (khuyến nghị cho MVP)
Nhất quán, nhẹ, đúng vibe Ninja School cổ điển. **Tile 16×16** (native của pack — xem [docs/06](../docs/06-cong-nghe.md)).

| Vai trò | Pack | Ghi chú |
|---|---|---|
| Tileset + nhân vật + quái | `ninja-adventure-pack/art-by-pixelboy-aaa/` | ⚠️ Bản này **phóng 4× và pha trộn tỉ lệ**. Dùng `…-4x-downscaled/` (77 file đã về native 16px) cho prototype, và tải bản gốc 16px từ itch.io trước khi làm thật |
| Map đi cảnh ngang | `environment/sunnyland-forest/` | tileset rừng + props, side-scroll |
| Nền parallax | `environment/parallax-background-forest-pixel-art/` | 4 lớp, 1280×360 — ghép thành 5120×1440 |
| Nền parallax (rộng) | `environment/forest-parallax/` | 792×384/lớp |
| Tile platform phụ | `environment/free-platformer-game-tileset/`, `environment/sideview-terrain-and-vilage-tileset/` | |
| Quái | `characters/50-monsters-pack-2d/` (228 ảnh) | |
| Samurai/NPC | `characters/samurai-sprites/` | nhỏ, 16px-scale |
| Kiến trúc Á Đông | `environment/chinese-roof/`, `environment/bamboo-silhouette/`, `environment/lpc-bamboo-cave-rocks-misc-objects/`, `environment/japanese-style-simple-backgrounds/` | |
| Font | `ui-font/digital-jots-5x5-pixel-font-with-katakana/` | có katakana |
| UI | `ui-font/pixel-ui-pack-750-assets/`, `ui-font/tiny-rpg-mana-soul-gui/` | thanh HP/MP |

### Track B — HD / vector (nét mượt, không pixel)
Nhân vật ninja **bộ animation đầy đủ nhất** — nhưng cao 230–360px, không khớp pixel tile.

| Vai trò | Pack | Animation |
|---|---|---|
| Ninja nam | `characters/ninja-adventure-free-sprite/` | Idle, Run, Jump, Attack, **Jump_Attack**, Throw, **Jump_Throw**, Slide, Dead + `Kunai.png` |
| Ninja nữ | `characters/ninja-girl-free-sprite/` | cùng bộ |
| Ninja chạy | `characters/ninja-run-free-sprites/` | 5 state × 10 frame |
| Kiếm sĩ | `characters/swordsman-hero-slim/` | |
| UI khớp style | `ui-font/free-game-gui/` | cùng tác giả pzUH |

> Bộ 9 animation của Track B gần như map 1:1 vào moveset Ninja School
> (đánh thường, phi tiêu/kunai, nhảy đánh, lướt). Nếu ưu tiên gameplay feel → chọn B.
> Nếu ưu tiên ráp map nhanh + nhất quán → chọn A.

---

## Hiệu ứng theo 3 hệ phái (Hỏa / Phong / Lôi)

| Hệ | Dùng pack |
|---|---|
| **Hỏa** | `vfx/animated-fire/`, `vfx/more-explosions/`, `vfx/weapon-slash-effect/Alternative 3 Fire/` |
| **Phong** | `vfx/smoke-aura/`, `vfx/animated-transitions-pack/`, `vfx/weapon-slash-effect/Alternative 2 Blue/` |
| **Lôi** | `vfx/lightning-effect/`, `vfx/plasma-electric-effect-animations/`, `vfx/weapon-slash-effect/Alternative 1 Purple/` |
| Chém chung | `vfx/pixel-art-sword-slash-effect/`, `vfx/slash-effect-collection/`, `vfx/weapon-slash-effect/Classic/` |
| Chiêu/charge | `vfx/2d-spell-effects/`, `vfx/fx-charge/` |
| Trúng đòn | `vfx/animations-blood-hit-and-both-d/` |

**Mẹo tiết kiệm công:** không cần 3 bộ sprite nhân vật riêng cho 3 hệ.
Lấy 1 ninja + **tint màu theo hệ** (đỏ/lục/tím) ở shader hoặc canvas filter, rồi ghép VFX tương ứng.

---

## Âm thanh

| Nhóm | Pack |
|---|---|
| Nhạc nền Á Đông | `music/looping-japanese-fight-track/`, `music/tyhosiasian/`, `music/hot-springs-town/`, `music/treacherous-path-loop/` |
| Nhạc thêm | `ninja-adventure-pack/art-by-pixelboy-aaa/audio/main.ogg`, `ninja-adventure-pack/NinjaAdventure-main/audio/music/` |
| SFX chém/đánh | `ninja-adventure-pack/art-by-pixelboy-aaa/audio/` (sword, attack, hit, death, Fire, heal) |
| SFX tổng hợp | `sfx/100-cc0-sfx-2/`, `sfx/50-rpg-sound-effects/`, `sfx/sfx-the-ultimate-2017-16-bit-mini-pack/`, `sfx/superpowers-assets-sound-effects/` |
| Bước chân | `sfx/fantozzis-footsteps-grasssand-stone/` |
| Nhặt đồ / tiền | `sfx/10-8bit-coin-sounds/` |
| Trúng đòn / chết | `sfx/5-hit-sounds-dying/` |

---

## Còn thiếu — phải tải tay từ itch.io

Mấy pack này itch.io khoá sau nút bấm (CSRF / "name your own price") nên không tải tự động được.
Bấm **"No thanks, just take me to the downloads"** là lấy free:

| Pack | Link | Vì sao nên lấy |
|---|---|---|
| Ninja Adventure Asset Pack (**bản full**) | https://pixel-boy.itch.io/ninja-adventure-asset-pack | Ở đây mới chỉ có ~275 ảnh subset. Bản full >1000 sprite + nhiều nhạc hơn. CC0 |
| Sengoku Pixel Pack | https://itch.io/game-assets/free/tag-ninja | nhân vật, yokai, vũ khí, UI |
| Eastern Mystic Pixel VFX | https://itch.io/game-assets/free/tag-ninja | ấn/khí/chém kiểu Á Đông |
| Eastern Mystic Sound Effects | https://itch.io/game-assets/free/tag-ninja | SFX kiếm + phép |
| Bamboo Forest Basic Tiles | https://itch.io/game-assets/free/tag-ninja | map tre — hiện chỉ có silhouette |

**Kiểm license từng pack itch.io**: một số bản free chỉ cho prototype/non-commercial.
Asset trong repo này thì đã lọc sẵn CC0.

---

## Lưu ý pháp lý

- Tên tác giả trong `CREDITS.md` được bóc tự động từ trang nguồn và **có thể lẫn tên người bình luận**.
  Trước khi phát hành, mở lại link `source` của từng pack để xác nhận tác giả + license.
- `concept-art/se-asian-lineart-david-lewis-johnson/` là tranh line-art (sách RPG), dùng cho
  màn hình loading / concept — **không phải sprite game**.
