# Spirit Seal Academy — game casual đi cảnh ngang

Học viện ninja, 3 hệ phái (Hỏa / Phong / Lôi), giải cứu tiền bối,
thu phục & nuôi quái đồng hành. Web game — **Phaser 4 + TypeScript + Vite**.

> *Một đứa trẻ không môn phái học cả ba hệ để cứu những người đã dạy nó —
> và phát hiện mình đang đi đúng con đường đã huỷ hoại Tổ Sư.*

---

## Thư mục

| Đường dẫn | Nội dung |
|---|---|
| [`docs/`](./docs/) | Tài liệu thiết kế — **bắt đầu ở đây** |
| [`data/`](./data/) | Dữ liệu nội dung (JSON): thoại, nhân vật, quái |
| [`assets/`](./assets/) | 52 pack asset CC0 — 4.916 ảnh, 841 audio |
| [`tools/`](./tools/) | Script tải asset, validate thoại, sinh kịch bản, sinh sprite & map |
| [`src/rules/`](./src/rules/) | **Luật chơi — TS thuần, không import Phaser**, test headless |
| [`src/game/`](./src/game/) | Lớp Phaser: scene, entity, HUD, tilemap |
| [`public/assets/`](./public/assets/) | Asset đã đóng gói cho game chạy (sprite, tileset, map, nền) |

## Tài liệu thiết kế

| # | File | Nội dung |
|---|---|---|
| 00 | [Master Plan](./docs/00-master-plan.md) | Trụ cột, vòng lặp cốt lõi, kiến trúc, lộ trình 3 giai đoạn, rủi ro |
| 01 | [Cốt truyện](./docs/01-cot-truyen.md) | Thế giới, 7 nhân vật, mạch 4 màn, twist, chủ đề → cơ chế |
| 02 | [Gameplay](./docs/02-gameplay.md) | Điều khiển, combat, juice, 3 nhánh skill, công thức bắt/Bond/tiến hoá |
| 03 | [Màn chơi](./docs/03-man-choi.md) | Beat sheet từng giây cho Map 0–4 |
| 04 | [Luật viết thoại](./docs/04-hoi-thoai.md) | R1–R13, giọng từng nhân vật, schema, i18n |
| 04b | [Kịch bản đầy đủ](./docs/04b-kich-ban.md) | 137 node thoại dạng đọc *(sinh tự động)* |
| 05 | [Bảng nội dung](./docs/05-bang-noi-dung.md) | Chỉ số quái, nguyên liệu, đường cong tiến độ, checklist |
| 06 | [Công nghệ (ADR)](./docs/06-cong-nghe.md) | Chọn Phaser 4, kiến trúc `rules/` vs `game/`, cấu hình pixel art |

## Dữ liệu

| File | Nội dung |
|---|---|
| [`data/dialogue.schema.json`](./data/dialogue.schema.json) | JSON Schema cho scene thoại |
| [`data/characters.json`](./data/characters.json) | 7 nhân vật + 5 hệ (màu tint, giọng, mở khoá) |
| [`data/monsters.json`](./data/monsters.json) | 13 quái, 4 độ hiếm, 3 loại ngọc, 6 nguyên liệu, cây tiến hoá |
| `data/dialogue/*.json` | 18 scene, 137 node, 49 loại `triggerEvent` |

## Lệnh

```bash
# Kiểm tra thoại: trần 18 từ, nextId trỏ đúng, speaker tồn tại, scene thoát được
python3 tools/validate-dialogue.py data

# Sinh lại kịch bản dạng đọc sau khi sửa JSON
python3 tools/export-script.py

# Xem toàn bộ asset trong trình duyệt
open assets/preview.html

# Thu nhỏ art bị phóng nearest-neighbor về native (lossless, ghi sang thư mục mới)
python3 tools/downscale-art.py assets/ninja-adventure-pack/art-by-pixelboy-aaa 4
```

> `docs/04b-kich-ban.md` **sinh tự động** — sửa `data/dialogue/*.json` rồi chạy
> `export-script.py`, đừng sửa tay file đó.

## Chạy game

```bash
npm install
npm run dev        # dev server (Vite)
npm run build      # build production -> dist/
npm run preview    # xem thử bản build

npm run test       # Vitest watch
npm run test:run   # chạy một lượt (450 test)
npm run typecheck  # tsc --noEmit
npm run lint       # ESLint type-aware

# E2E chạy GAME THẬT trong Chrome — 50 kiểm tra, có cả ca xấu và đo độ mượt.
# Xuất báo cáo HTML kèm ảnh chụp: tests/e2e/report/index.html
npm run build && npm run preview &
npm run test:e2e
```

**Điều khiển:** `←/→` hoặc `A/D` chạy · `Space/W/↑` nhảy (giữ để nhảy cao) ·
`↓` tụt xuống bục gỗ · `J` combo 3 nhát · **`H` đỡ — Hỏa Phản, đỡ đúng nhịp
trong 0,18s thì trả lại gấp đôi** · `K` phi tiêu · `L` giữ để nén Ấn
*(quá 1,6s thì tự choáng)* · `I` ném ngọc bắt quái · `E` tương tác ·
`Space/E` tiếp thoại · `ESC` bỏ qua đoạn thoại · `1/2/3` chọn đáp án.
`M` tắt/bật tiếng *(nhớ lựa chọn cho lần sau)*.

## Trạng thái

- [x] Asset CC0 (52 pack) + bảng mapping theo vai trò
- [x] Thiết kế: cốt truyện, gameplay, 4 beat sheet, 137 node thoại
- [x] Dữ liệu + schema + validator
- [x] **Giai đoạn 1 — MVP chơi được**: Map 0 Trường Học + Map 1 Rừng Tập Sự,
      combo/phi tiêu/nén Ấn, 4 loại quái, bắt quái, mini-boss Lang Ám có nhịp hở
      sườn, **Hỏa Phản (đỡ phản đòn)**, **Gắn Bó nối vào vòng chơi**, thoại đọc
      từ JSON, save/load localStorage.
      450 unit test + 50 kiểm tra e2e trên game thật, lint sạch.

## Giấy phép asset

Toàn bộ `assets/` là **CC0 / Public Domain** — dùng thương mại được, không bắt buộc
ghi công. Danh sách nguồn: [`assets/CREDITS.md`](./assets/CREDITS.md).
Tên tác giả trong file đó bóc tự động nên **có lẫn tên người bình luận** —
xác nhận lại qua link `source` trước khi phát hành.
