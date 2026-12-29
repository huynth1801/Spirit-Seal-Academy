# 06 — Quyết định công nghệ (ADR)

**Ngày:** 2026-12-28 · **Trạng thái:** đã chốt · **Thay thế:** dòng "Canvas/PixiJS" trong [00-master-plan](./00-master-plan.md)

---

## Quyết định

| Lớp | Chọn | Phiên bản THỰC TẾ ĐÃ CÀI (2026-12-29) |
|---|---|---|
| Ngôn ngữ | **TypeScript** `strict`, zero `any` | `6.0.3` ¹ |
| Game framework | **Phaser 4** (Arcade Physics) | `4.3.0` |
| Build / dev server | **Vite** | `8.4.6` |
| Test | **Vitest** (chạy headless, không cần canvas) | `4.1.12` ² |
| Validate dữ liệu runtime | **Zod** — schema là nguồn sự thật, type suy ra từ schema | `^4` |
| Map editor | **Tiled** → xuất JSON (Phaser có loader sẵn) | — |
| Atlas sprite | Aseprite JSON *(Phaser đọc native)* hoặc free-tex-packer | — |
| Audio | Phaser Sound Manager (WebAudio) | — |
| Deploy | **Cloudflare Pages** (static output từ Vite) | — |
| Lint | ESLint + typescript-eslint (`strictTypeChecked`) | `10.17.0` / `8.77.0` |

> ¹ **Không phải TypeScript 7.** `typescript-eslint@8.77` khai peer `typescript >=4.8.4 <6.1.0`;
> không bản nào (kể cả canary) hỗ trợ TS 7 tại thời điểm cài. Chọn giữ lint type-aware
> hơn là giữ số phiên bản — nâng lên TS 7 khi typescript-eslint mở peer range.
>
> ² **Không phải Vitest 5.** `npm 10.8.2` (bản đang có trên máy) crash
> `Cannot read properties of null (reading 'edgesOut')` khi giải phụ thuộc của
> `vitest@5`; `npx npm@11` thì cài được. Chọn hạ Vitest thay vì đụng vào npm toàn cục
> của người dùng. Nâng lên Vitest 5 sau khi npm được cập nhật.

```bash
npm create vite@latest spirit-seal-academy -- --template vanilla-ts
npm i phaser zod
npm i -D vitest @types/node eslint typescript-eslint
```

---

## Vì sao Phaser, không phải PixiJS

Master plan ban đầu ghi "Canvas/PixiJS". **Đó là lựa chọn sai cho game này**, và đây là lý do:

> **PixiJS là một *renderer*. Phaser là một *game framework*.**

Game này là platformer đi cảnh ngang. Nó cần: va chạm tilemap, **bục một chiều**
(nhảy xuyên từ dưới, đứng được ở trên), camera bám + rung, quản lý scene,
animation sprite, input, audio, asset loader. Phaser cho sẵn **toàn bộ**.
PixiJS cho vẽ sprite — phần còn lại tự viết.

Riêng "va chạm tilemap + bục một chiều + variable jump cho đúng tay" đã là
vài tuần tự viết và dò lỗi. Đó là thời gian không đổi lấy thứ gì người chơi thấy được.

### Khi nào PixiJS mới thắng
- Đã có sẵn engine riêng, chỉ cần lớp vẽ.
- Cần hiệu ứng render bất thường (shader tuỳ biến nặng, pipeline WebGPU riêng).
- Không phải platformer — ví dụ game thẻ bài, puzzle tĩnh, visualization.

Không điều nào đúng ở đây. Chọn PixiJS là **tự nhận thêm việc viết engine**
trong khi mục tiêu Giai đoạn 1 là chứng minh vòng lặp chơi có vui hay không.

### Vì sao Arcade Physics, không phải Matter
Arcade là AABB thuần — không xoay, không trượt, không nảy. Đó chính xác là
thứ platformer cần. Matter là physics vật rắn: nhân vật sẽ trượt dốc, xoay khi
va chạm, và kẹt góc. Dùng Matter cho platformer là chọn sai công cụ.

---

## Kiến trúc: điều chỉnh lại ranh giới `sim/`

Master plan nói tách `sim/` thuần TS khỏi render. **Giữ nguyên tinh thần, nhưng
kẻ lại ranh giới cho đúng chỗ.** Tách tất-cả-mọi-thứ khỏi Phaser là chống lại framework.

```
src/
  rules/            ← TS THUẦN. Không import Phaser. Test bằng Vitest, không cần canvas.
    capture.ts      ← captureRateBp, rollCapture        (basis point + RNG có seed)
    bond.ts         ← applyBond, tierFloor              (luật phanh bondFloor)
    evolution.ts    ← điều kiện tiến hoá, rẽ nhánh
    progression.ts  ← skill tree, map state, save schema
    dialogue.ts     ← chạy đồ thị thoại, phát triggerEvent
    rng.ts          ← mulberry32 từ runSeed
  game/             ← Phaser. Scene, sprite, physics, camera, audio, input.
    scenes/
    entities/
    Juice.ts        ← hitstop, shake, damage number
  data/             ← nạp + validate JSON bằng Zod
```

**Luật ranh giới:** `rules/` quyết định **điều gì đúng** (bắt trúng không, Bond bao nhiêu,
tiến hoá được chưa). `game/` quyết định **nó trông ra sao và chuyển động thế nào**.

| Thuộc `rules/` — cần test | Thuộc `game/` — để Phaser lo |
|---|---|
| Tỉ lệ bắt, Bond, tiến hoá, skill tree, save | Va chạm tilemap, trọng lực, nhảy |
| Đồ thị thoại, `triggerEvent` | Vẽ sprite, animation, camera |
| Bảng sát thương, state machine trạng thái | Phát âm thanh, nạp asset |

**Determinism — nói cho đúng phạm vi:** master plan ghi "replay chỉ cần seed + input".
Thực tế, **chỉ `rules/` cần tất định**, và nó tất định được vì là hàm thuần + RNG có seed.
Physics của Phaser phụ thuộc delta-time float nên **không** bit-exact — và không cần,
vì không có ai cần replay chính xác từng frame. Thứ thật sự phải tái hiện được là
"tại sao bắt hụt 5 lần liên tiếp", và nó nằm trọn trong `rules/capture.ts`.

---

## Pixel art: cấu hình render

### Phát hiện về asset — grid gốc là **16×16**, nhưng mirror không đồng nhất

Master plan ghi tile `32×32`. Kiểm tra pack chủ lực
(`assets/ninja-adventure-pack/art-by-pixelboy-aaa/`) cho kết quả khác.

Cách kiểm: thu nhỏ `n×` bằng nearest-neighbor rồi phóng lại `n×`; nếu trùng khít
ảnh gốc thì thông tin nằm trọn ở độ phân giải thấp, tức ảnh là **bản phóng `n×`**.
Chạy trên cả 275 file:

| Nhóm | Phóng 4× | Phóng 2× | Native (1×) |
|---|--:|--:|--:|
| `player` | 12 | 12 | 0 |
| `weapons` | 24 | 0 | 1 |
| `grass` | 3 | 0 | 0 |
| `objects` | 11 | 10 | 0 |
| `monsters` | 14 | 32 | 0 |
| `particles` | 9 | 24 | 118 |
| `tilemap` | 2 (`ground`, `details`) | 0 | 1 (`Floor`) |

**Hai kết luận, và chúng khác nhau:**

1. **Grid gốc của pack là `16×16`.** `ground.png` (3648×3200) và `details.png`
   là bản phóng 4× lossless → nguyên bản `912×800` = **57×50 tile 16px**.
   Sprite `player` và `weapons` cũng vậy. Đây là cơ sở để chốt tile size.

2. **Nhưng mirror này pha trộn tỉ lệ.** 32 file `monsters` và 24 file `particles`
   chỉ giảm được 2×, 118 file `particles` là native. Nghĩa là tác giả mirror
   (`clear-code-projects/Zelda`) phóng 4× phần lớn art cho game top-down tile 64px
   của họ, nhưng vẽ thêm / lấy thêm một số asset ở tỉ lệ khác.

   **Dùng thẳng mirror này = pixel lệch kích thước giữa các đối tượng** — nhân vật
   pixel 4px trong khi particle pixel 1px. Đó là lỗi nhìn thấy ngay.

> **Việc cần làm:** tải **bản gốc 16px từ itch.io** thay vì cố un-upscale mirror.
> Bản full còn nhiều sprite hơn và đồng nhất tỉ lệ.
> *(link: [assets/README.md](../assets/README.md) §"Còn thiếu")*
>
> Trong lúc chờ, `tools/downscale-art.py` đã khôi phục **77 file** chắc chắn là
> phóng 4× (gồm toàn bộ `player` 4× và `weapons`) về native 16px —
> đủ để dựng prototype Map 1. 198 file còn lại nó **cố tình không đụng vào**.

### Chốt lại
| | |
|---|---|
| Tile | **16×16 px** (native của asset) |
| Canvas logic | **480×270** → thấy 30×17 tile |
| Scale lên màn hình | **integer scale** ×2/×3/×4 (×4 = 1920×1080) |

Render ở độ phân giải thấp rồi **phóng cả framebuffer** — đó là cách duy nhất
cho pixel art sắc nét. Phóng từng sprite riêng lẻ sẽ cho pixel lệch kích thước giữa các đối tượng.

```ts
// src/game/config.ts
export const GAME_CONFIG: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 480, height: 270,            // canvas logic — KHÔNG đổi theo màn hình
  pixelArt: true,                      // nearest-neighbor, tắt antialias
  roundPixels: true,                   // sprite không nằm giữa 2 pixel
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    zoom: Phaser.Scale.MAX_ZOOM,       // chỉ phóng theo bội số nguyên
  },
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: 900 }, tileBias: 16 },  // tileBias = cỡ tile
  },
};
```

> `tileBias: 16` quan trọng với tile nhỏ — để mặc định (16 cho tile 16px là vừa đủ)
> thì nhân vật rơi nhanh sẽ không xuyên qua sàn.

### Đưa asset về native 16px
`tools/downscale-art.py` thu nhỏ đúng 4× bằng nearest-neighbor —
**không mất một pixel nào**, vì bản 4× vốn là phóng từ nó ra.
Ghi sang thư mục mới, giữ nguyên bản gốc.

```bash
python3 tools/downscale-art.py assets/ninja-adventure-pack/art-by-pixelboy-aaa 4
```

Hoặc tải thẳng bản gốc 16px từ itch.io *(xem [assets/README.md](../assets/README.md))* —
bản full còn nhiều sprite hơn.

---

## Hệ quả

### Được
- Tilemap + bục một chiều + camera + audio: dùng ngay, không tự viết.
- Loader Tiled JSON có sẵn → quy trình làm map đúng như plan, không cần cầu nối.
- `rules/` vẫn test được headless bằng Vitest, đúng mục tiêu ban đầu.
- Phaser 4 là bản viết lại bằng TypeScript → typing thật, không phải `@types` bên thứ ba.

### Mất
- Bundle nặng hơn PixiJS. **Đo thật sau Giai đoạn 1: 1.726 MB raw / 465 KB gzip**
  (ước ~1,1 MB gzip trong bản nháp tài liệu này là SAI — đã sửa). Với game có 300MB
  asset thì đây không phải vấn đề — nhưng vẫn nên code-split khi thêm Map 2–4:
  nạp scene theo map, không nạp hết lúc khởi động.
- Buộc theo vòng đời scene của Phaser. Chấp nhận được, và chính là thứ ta muốn không phải tự viết.
- Phaser 4.3.0 mới ra 2026-12-10. Nếu gặp bug chặn đường, hạ về `4.2.1` (09/07/2026) là lối thoát.

### Rủi ro cần theo dõi
| Rủi ro | Dấu hiệu | Xử lý |
|---|---|---|
| Logic rò vào `game/` | Thấy công thức sát thương trong file Scene | Lint rule cấm `game/` export hàm tính toán |
| `rules/` lỡ import Phaser | Vitest chậm đi, hoặc đòi DOM | ESLint `no-restricted-imports` chặn `phaser` trong `src/rules/**` |
| Bundle phình | Lần tải đầu > 3s trên 4G | Code-split theo scene, lazy-load atlas từng map |
