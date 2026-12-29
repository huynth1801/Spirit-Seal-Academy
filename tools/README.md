# tools/

Script dùng để tải thêm asset CC0 và cập nhật metadata.

| Script | Dùng để |
|---|---|
| `oga-download.sh <assets-root> <opengameart-slug> <category>` | Tải 1 pack CC0 từ OpenGameArt vào `assets/<category>/<slug>/` kèm `SOURCE.txt` |
| `extract-archives.py <assets-root>` | Giải nén mọi `.zip/.7z/.rar` còn sót (cần `brew install sevenzip` cho .7z) |
| `make-credits.py <assets-root>` | Sinh lại `assets/CREDITS.md` + `assets/asset-index.json` |
| `make-preview.py <assets-root>` | Sinh lại `assets/preview.html` |

Tìm slug CC0 mới trên OpenGameArt (type 9 = 2D art, 12 = nhạc, 13 = SFX):

```
curl -sL "https://opengameart.org/art-search-advanced?keys=bamboo&field_art_type_tid%5B%5D=9&field_art_licenses_tid%5B%5D=4&sort_by=count&sort_order=DESC" \
  | grep -oE '/content/[a-z0-9-]+' | sort -u
```

Ví dụ thêm pack mới rồi cập nhật lại metadata:

```
./tools/oga-download.sh ./assets <slug> environment
python3 tools/extract-archives.py ./assets
python3 tools/make-credits.py ./assets && python3 tools/make-preview.py ./assets
```

---

## Script tài liệu & dữ liệu

| Script | Dùng để |
|---|---|
| `validate-dialogue.py <data-dir>` | Kiểm tra `data/dialogue/*.json`: trần 18 từ, `nextId` trỏ đúng, `speaker` có thật, `dialogueId` không trùng, scene thoát được. Thoát mã 1 nếu lỗi → dùng được trong pre-commit / CI |
| `export-script.py [data-dir] [out]` | Sinh `docs/04b-kich-ban.md` từ JSON thoại. **Chạy lại sau mỗi lần sửa thoại** |

```bash
python3 tools/validate-dialogue.py data && python3 tools/export-script.py
```

---

## Script xử lý asset

| Script | Dùng để |
|---|---|
| `downscale-art.py <thư-mục> [hệ-số]` | Thu nhỏ art pixel bị phóng nearest-neighbor về native. **Chỉ đụng file kiểm chứng được là bản phóng đúng hệ số** (thu nhỏ rồi phóng lại, so khít ảnh gốc). Ghi sang `<src>-<n>x-downscaled/`, giữ nguyên bản gốc |

Cần `Pillow`: `pip3 install Pillow`

---

## Script sinh asset cho Giai đoạn 1

Bộ asset CC0 đã tải về **không có quái nhìn ngang, có animation, ở đúng cỡ ~15px**
của nhân vật chính (`50-monsters-pack-2d` là art tĩnh 64×64 nhìn chính diện,
`samurai-sprites` là sheet top-down 48×48, các pack ninja HD là vector 500–900px).
Thay vì ghép art lệch tông hoặc để hình hộp trống, quái Giai đoạn 1 được **sinh ra
từ pixel-art viết bằng ASCII** — đọc và sửa được trực tiếp trong script.

| Script | Dùng để |
|---|---|
| `pack-ninja-sheet.py` | Gom 27 frame rời của nhân vật thành `public/assets/sprites/ninja.png` (1080×29, frame 40×29) |
| `make-enemy-sprites.py` | Sinh sprite quái + vật thể từ ASCII art: `cuong_thu` (3 frame 16×12), `truc_linh` (2×10×15), `diem_huynh` (2×8×8), `lang_am` (2×24×16), `shuriken`, `seal_pillar` (3 mức hỏng), `cage`. **Có kiểm tra bảng màu**: ký tự lạ trong ASCII art sẽ báo đúng hàng/cột thay vì vẽ ra pixel sai |
| `make-maps.py` | Sinh `public/assets/maps/map0_truong_hoc.json` và `map1_rung_tap_su.json` theo Tiled JSON. Toạ độ bám nhịp màn ở `docs/03-man-choi.md`. **Luật dựng bục: cách nhau ≤3 ô cao / ≤4 ô ngang** — đúng tầm nhảy (~3,8 ô) |
| `preview-map.py <map.json> <out.png>` | Vẽ map ra PNG kèm nhãn vật thể. Dùng để *nhìn* xem bục có với tới được không — cách này đã bắt được một rương đặt cao 7 ô, không thể lấy |

```bash
python3 tools/make-enemy-sprites.py && python3 tools/make-maps.py
python3 tools/preview-map.py public/assets/maps/map1_rung_tap_su.json /tmp/map1.png
```

Cần `Pillow`: `pip3 install Pillow`
