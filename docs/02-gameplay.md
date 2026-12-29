# 02 — Gameplay

---

## 1. Điều khiển

| Hành động | Phím | Ghi chú |
|---|---|---|
| Chạy | `←` `→` / `A` `D` | Tăng tốc 0.12s, không tức thời |
| Nhảy | `Space` / `K` | Giữ lâu = nhảy cao hơn (variable jump) |
| Tụt bục | `↓` + `Space` | Chỉ với bục gỗ |
| Đánh | `J` | Combo 3 nhát, cửa sổ nối 0.35s |
| Đỡ *(Hỏa Phản)* | `H` | Mở ở Màn 1. Đứng tấn — không vừa chạy vừa đỡ |
| Nén Ấn | Giữ `J` | Thả đúng lúc = nổ. Giữ quá tay = **tự choáng** |
| Phi tiêu | `L` | Tự hồi 1 viên/1.5s, trần 5 viên |
| Lướt | `Shift` | Mở ở Màn 2 |
| Lệnh đồng hành | `E` | Gọi quái dồn đòn vào mục tiêu đang khoá |
| Ném ngọc | `Q` | Chỉ hiện khi quái dưới ngưỡng bắt |
| Bỏ qua thoại | `Esc` | Khoá ở lần đầu nếu scene < 5s |

---

## 2. Chiến đấu

### 2.1 Combo & cửa sổ
```
Nhát 1 ──0.35s──▶ Nhát 2 ──0.35s──▶ Nhát 3 ──[khoá 0.5s]──▶
   12 dmg           14 dmg            22 dmg + đẩy lùi 24px
```
Nhát 3 có **recovery 0.5s** — đây là chỗ người chơi bị phạt nếu tham.
Cùng một luật áp lên Dư Ảnh: mọi Dư Ảnh đều hở sau chuỗi đòn.
*(Xem [cốt truyện §4](./01-cot-truyen.md) — đây là chủ đề được mã hoá thành cơ chế.)*

### 2.2 Nén Ấn — luật "dừng đúng lúc"
```
giữ J:  0 ────0.8s────┬────1.6s────▶ TỰ CHOÁNG 0.8s
                      │
                 cửa sổ nổ
                  (0.8–1.6s)
```
Nén quá tay thì nổ trong tay. **Luật này đúng với cả người chơi lẫn Dạ Ảnh** —
đó là lý do Tổ Sư sụp đổ, và người chơi học nó bằng ngón tay chứ không bằng thoại.

### 2.3 Juice — số cụ thể

| Hiệu ứng | Thường | Đòn kết / phản công | Chuyển pha Boss |
|---|---|---|---|
| Hitstop | 50 ms | 90 ms | 140 ms |
| Screen shake | 3 px / 120 ms | 6 px / 200 ms | 10 px / 300 ms |
| Hit flash | 2 frame trắng | 3 frame + tint hệ | — |
| Knockback | 8 px | 24 px | — |
| Số sát thương | pop 0.35s, trôi lên 18px | to hơn 1.4×, màu hệ | — |

### 2.4 Hợp đồng telegraph (bắt buộc với MỌI quái)
1. Đòn gây sát thương ≥ 15% HP player **phải** có telegraph ≥ `0.35s`.
2. Telegraph = đổi sprite + viền đỏ + **1 frame đứng yên** ngay trước khi ra đòn.
3. Không có đòn nào ra mà không đi kèm âm thanh báo trước.

Vi phạm 3 điều này = bug, không phải "độ khó".

---

## 3. Ba nhánh kỹ năng

Mỗi nhánh 6 node: 3 node Bậc 1 (mở ngay khi cứu tiền bối), 3 node Bậc 2
(cần Mảnh hệ tương ứng). Người chơi **học được cả ba** — đó là cả đặc quyền
lẫn mối nguy của Ngoại Sinh.

### 3.1 Hỏa — Kiếm Hỏa *(Màn 1)*
| Node | Tên | Hiệu lực |
|---|---|---|
| H1 ★ | **Hỏa Phản** | Đỡ đúng nhịp (cửa sổ `0.18s`) → phản đòn `200%` sát thương |
| H2 | Liên Trảm | Combo 3 → 4 nhát; nhát 4 gây **Thiêu** `5 dmg/s` trong `3s` |
| H3 | Nghịch Hỏa | Phản công thành công → hồi `8%` HP |
| H4 | Bạo Diệm | Thiêu lan sang quái cách ≤ `2` ô |
| H5 | Phá Khiên | Nhát 3 phá khiên gỗ và khiên ấn *(mở cách đánh Ấn Quỷ)* |
| H6 | Hỏa Tức | Giữ `J` ngay sau phản công → đòn nén cháy, `+50%` lên mục tiêu đang Thiêu |

**Chi tiết Hỏa Phản** *(bổ sung khi dựng Màn 1 — phần trên chỉ ghi cửa sổ và hệ số)*

| Thông số | Giá trị | Lý do |
|---|---|---|
| Cửa sổ đỡ | `0.18s` | như bảng trên |
| Phản lại | `200%` sát thương **của đòn vừa đỡ** | lời Hỏa Lang: *"đỡ đúng nhịp, trả lại gấp đôi"* |
| Khoá khi bấm hụt | `0.26s` | không có phạt thì bấm loạn là tối ưu, "đúng nhịp" mất nghĩa |
| Hồi chiêu | `0.6s` | tính từ lúc bấm, kể cả khi đỡ trúng |
| Bất tử sau khi đỡ trúng | bằng `invulnerableMs` | nếu không, đòn kế trong cùng nhịp vuốt ăn thẳng mặt |
| Đỡ được | mọi đòn **tấn công** | rơi hố KHÔNG đỡ được — không ai đỡ được trọng lực |

Một lần bấm chỉ đỡ được **một** đòn. Đang đỡ thì không di chuyển —
`docs/03-man-choi.md` dòng 65: Màn 1 *"dạy đỡ ≠ né"*.

Luật nằm ở `src/rules/parry.ts` (test headless), phần nhìn ở `src/game/entities/Player.ts`.

### 3.2 Phong — Phi Tiêu *(Màn 2)*
| Node | Tên | Hiệu lực |
|---|---|---|
| P1 ★ | **Lướt** | Dash `0.22s`, i-frame `0.12s`, hồi chiêu `1.2s` |
| P2 | Song Tiêu | Phi tiêu bắn 2 viên hình chữ V |
| P3 | Phong Ngấn | Lướt để lại vệt gió — **Làm chậm** `25%` trong `2s` |
| P4 | Lướt Kép | 2 lần lướt liên tiếp trước khi vào hồi chiêu |
| P5 | Tiêu Hồi | Phi tiêu trúng mục tiêu → giảm `0.2s` hồi chiêu Lướt |
| P6 | Nghịch Phong | Lướt xuyên qua quái, để lại **Làm chậm** `40%` |

### 3.3 Lôi — Ấn Thuật *(Màn 3)*
| Node | Tên | Hiệu lực |
|---|---|---|
| L1 ★ | **Nén Ấn** | Giữ `0.8s` → nổ vùng `3` ô, **Choáng** `1s`. Quá `1.6s` → tự choáng `0.8s` |
| L2 | Lôi Dẫn | Sét lan sang `2` mục tiêu gần nhất |
| L3 | Tĩnh Trường | Quái trong vùng nén bị **Làm chậm** `30%` |
| L4 | Tam Ấn | Nén 3 cấp (`0.4` / `0.8` / `1.4s`); cấp 3 Choáng `2s` |
| L5 | Ấn Hoàn | Thả đúng cấp (cửa sổ `0.15s`) → không tốn hồi chiêu |
| L6 | **Phong Ấn Thủ** | Choáng từ Nén Ấn cộng `+3500bp` tỉ lệ bắt (thay vì `+2000bp`) |

> **L6 là node then chốt của build bắt quái.** Nhánh Lôi không chỉ là khống chế —
> nó là nhánh *thu phục*. Người chơi muốn sưu tầm đầy đủ sẽ tự tìm đến Lôi,
> và điều đó đưa họ đến Màn 3, nơi có đoạn truyện nặng nhất.

### 3.3b Cài đặt — luật mở node

Dữ liệu: `data/skills.json` (18 node, có schema Zod chặn ở biên).
Luật: `src/rules/skills.ts` (thuần, test headless). Mã node (`H1`, `L6`) **chính
là giao kèo** giữa dữ liệu và gameplay — mã game hỏi `hasNode(state, 'L6')`.

| Luật | Giá trị | Nguồn |
|---|---|---|
| Node bậc 1 | miễn phí, cấp NGAY khi nhánh mở | §3 "mở ngay khi cứu tiền bối" |
| Node bậc 2 | tốn Mảnh hệ (`manh_hoa` / `manh_phong` / `manh_loi`) | §3 "cần Mảnh hệ tương ứng" |
| Giá bậc 2 | `3` / `4` / `5` Mảnh theo thứ tự trong nhánh | **chọn khi cài đặt — tài liệu không ghi** |
| Tiên quyết | phải cùng nhánh, không được trỏ lên bậc cao hơn | **chọn khi cài đặt** — chặn node không bao giờ mở được |

> **Hai chỗ trên là lựa chọn của người cài đặt, không phải điều tài liệu quy
> định.** Bảng giá nằm gọn trong `data/skills.json` nên chỉnh lại không phải sửa
> mã. Nếu thiết kế muốn giá khác, sửa `shardCost` là xong.

Cấp node bậc 1 dùng `syncTier1Nodes` — idempotent, nên vừa chạy được lúc mở
nhánh giữa màn, vừa tự bù cho bản lưu ghi từ trước khi có cây kỹ năng.

### 3.4 Thức Tỉnh *(sau Màn 4)*
Chọn **1 hệ làm chủ**: node Bậc 2 cuối của hệ đó lên `+1` cấp, và mở
**Đòn Cộng Hưởng** với quái đồng hành cùng hệ. Đổi hệ chủ được, mất
`3 Mảnh Thức Tỉnh` — không khoá chết lựa chọn của người chơi casual.

---

## 4. Bắt quái (Taming)

### 4.1 Điều kiện mở lượt bắt
Cả ba phải đúng:
1. Quái **không phải Boss cốt truyện**. *(Dư Ảnh mini-boss mở ở chế độ tái đấu sau Màn 4.)*
2. Máu dưới ngưỡng: `≤ 25%` HP, nới thành `≤ 35%` nếu đang **Choáng** hoặc **Trói**.
3. Còn ít nhất 1 **Ngọc Thu Phục** trong túi.

### 4.2 Công thức — tính bằng basis point (phần vạn)

> **Không dùng float.** `0.55 × 1.96 × 1.30` cho kết quả lệch ở chữ số cuối
> giữa các máy; số nguyên thì không. Lệch 1 phần vạn không ai thấy — nhưng
> bug "cùng điều kiện, khác kết quả" thì không tài nào tái hiện được.

```ts
// sim/taming/captureRate.ts  — toàn bộ phép tính là số nguyên bp (0..10000)
const BP = 10_000;

const BASE_BP = { thuong: 5500, tinh_anh: 2500, hiem: 1000, du_anh: 800 } as const;
const GEM_BP  = { ngoc_thuong: 10_000, ngoc_tinh_anh: 13_500, an_phong_he: 16_000 } as const;

const HP_COEFF_BP   = 12_000;  // hệ số 1.2 → nới số này nếu muốn HP nặng hơn
const ELEMENT_BP    = 1_500;   // đòn cuối khắc hệ
const STUN_BP       = 2_000;   // Choáng / Trói  (3_500 nếu đã học L6 Phong Ấn Thủ)
const SLOW_BP       = 1_000;   // Làm chậm
const FLOOR_BP      = 500;     // 5%  — không bao giờ khoá chết 0%
const CEIL_BP       = 9_500;   // 95% — luôn chừa chỗ cho xui

export function captureRateBp(i: CaptureInput): number {
  // 1. Hệ số máu: 10000 (đầy máu) .. 22000 (sắp chết)
  const hpFactorBp = BP + Math.floor((i.maxHp - i.hp) * HP_COEFF_BP / i.maxHp);

  // 2. Cộng dồn thưởng hệ + trạng thái
  let bonusBp = BP;
  if (i.finisherMatchedElement) bonusBp += ELEMENT_BP;
  if (i.stunned || i.rooted)    bonusBp += i.hasPhongAnThu ? 3_500 : STUN_BP;
  else if (i.slowed)            bonusBp += SLOW_BP;

  // 3. Ngọc — Ấn Phong Hệ tụt về 1.0 nếu ném sai hệ
  const gemBp = (i.gem === 'an_phong_he' && !i.gemElementMatches)
    ? BP : GEM_BP[i.gem];

  // 4. Nhân dồn, chia lại sau mỗi bước để không tràn
  let rate = BASE_BP[i.rarity];
  rate = Math.floor(rate * hpFactorBp / BP);
  rate = Math.floor(rate * bonusBp    / BP);
  rate = Math.floor(rate * gemBp      / BP);

  return Math.min(CEIL_BP, Math.max(FLOOR_BP, rate));
}

// Gieo: rng là PRNG có seed từ runSeed — KHÔNG dùng Math.random()
export const rollCapture = (rate: number, rng: Rng) => rng.nextInt(BP) < rate;
```

### 4.3 Bảng tỉ lệ thực tế
Giả định: Ngọc Thường, không thưởng gì thêm.

| Độ hiếm | HP 25% | HP 10% | HP 25% + Choáng + khắc hệ | HP 10% + Choáng + khắc hệ + L6 | …thêm Ấn Phong Hệ |
|---|--:|--:|--:|--:|--:|
| Thường | **95%** | **95%** | **95%** | **95%** | **95%** |
| Tinh Anh | 48% | 52% | 64% | 78% | **95%** |
| Hiếm | 19% | 21% | 26% | 31% | 50% |
| Dư Ảnh | 15% | 17% | 21% | 25% | 40% |

*(Số trong bảng tính bằng chính công thức ở §4.2, không ước lượng bằng tay.)*

**Đọc bảng này cho đúng:** HP chỉ là **cổng vào**, không phải đòn bẩy chính —
từ 25% xuống 10% chỉ thêm vài phần trăm. Đòn bẩy thật là **Choáng + ngọc đúng hệ**.
Đây là chủ ý: nó đẩy người chơi đi học nhánh Lôi và chế ngọc ở Lò Luyện Ấn,
thay vì ngồi mài máu từng con.

Muốn HP nặng hơn → nâng `HP_COEFF_BP`. Đó là một con số, một chỗ sửa.

### 4.4 Bắt hụt
Quái **không biến mất**. Nó **cuồng nộ 3 giây**:
- Tốc độ đánh `+40%`
- Telegraph đổi màu (vẫn giữ `0.35s` — hợp đồng telegraph không được phá)
- Không hồi máu

Thiết kế này biến thất bại thành *một pha né đòn*, không phải một màn hình thua.

### 4.5 Giới hạn đội hình
- Ra trận tối đa **2** con. Gợi ý ghép: 1 Tank/Hỗ trợ + 1 Công kích.
- Dư thì về **Chuồng** ở hậu viện. Không giới hạn số con trong Chuồng.
- Bắt khi đội đã đầy → tự gửi Chuồng, có bark báo (`sys_party_full`).

---

## 5. Độ thân thiết (Bond)

| Mốc | Điểm | Quyền lợi |
|---|---|---|
| **Cảnh Giác** | 0–29 | Chỉ lệnh cơ bản; `15%` bỏ qua lệnh phối hợp |
| **Quen Thuộc** | 30–69 | **Nhặt đồ tự động** (bán kính 3 ô) + giảm `10%` hồi chiêu kỹ năng phụ |
| **Đồng Điệu** | 70–119 | **Đòn Cộng Hưởng** khi player dùng đúng skill hệ; hồi máu nhẹ sau mỗi wave |
| **Huyết Ấn** | 120+ | **Miễn 1 choáng/đẩy lùi mỗi trận** cho chủ nhân; mở tiến hoá Bậc 3 |

### 5.1 Sự kiện tăng/giảm

| Sự kiện | Điểm | Trần mỗi lượt chơi |
|---|--:|---|
| Đi cùng qua màn | `+2` | — |
| Hạ Elite / Boss cùng nó | `+5` | — |
| Cho ăn đúng món hợp hệ | `+8` … `+15` | **1 lần/lượt** (chặn farm) |
| Nó cứu chủ nhân khỏi đòn chí mạng | `+10` | 2 lần/lượt |
| Nó gục vì bãi quá cấp | `-3` | — |

### 5.2 Luật phanh (quan trọng cho casual)
> **Bond không bao giờ tụt xuống dưới mốc đã từng đạt.**

Chạm `70` một lần thì sàn vĩnh viễn là `70`. Người chơi casual bỏ game vì
mất tiến độ, không phải vì game dễ. Cơ chế trừng phạt ở đây chỉ để *nhắc*,
không để *lấy lại*.

```ts
// sim/taming/bond.ts
function applyBond(c: Companion, delta: number): Companion {
  const raw  = c.bond + delta;
  const next = Math.max(c.bondFloor, Math.min(BOND_MAX, raw));
  return { ...c, bond: next, bondFloor: Math.max(c.bondFloor, tierFloor(next)) };
}
```

**Và Bond là payoff của cốt truyện.** Ở Màn 4, Tĩnh Trúc nói về người chơi:
*"Nhưng nó không đi một mình. Ngài thì có."* — nếu quái nào đó đã đạt Huyết Ấn,
câu đó đổi thành *"Nhưng nó dắt theo cả một bầy. Ngài thì chưa từng."*
*(node `a4_12b` trong `data/dialogue/act4-dinh-phong-an.json`)*

---

## 6. Tiến hoá

Mỗi quái **2–3 bậc**: `Ấu Thể → Trưởng Thành → Thức Ấn`.

### 6.1 Điều kiện — cần đủ cả ba
| | Bậc 2 | Bậc 3 |
|---|---|---|
| Level | `≥ 6` | `≥ 12` |
| Bond | `≥ 70` (Đồng Điệu) | `≥ 120` (Huyết Ấn) |
| Nguyên liệu | `2–3` Đá Nâng Cấp + `4–8` Mảnh hệ | `5–7` Đá Nâng Cấp + `10–14` Mảnh hệ |

Thiếu Bond mà đủ level → chặn, kèm bark: *"Chưa đủ thân. Ép tiến hoá thì chỉ được cái xác to."*

### 6.2 Hai nhánh ở Bậc 3
| Nhánh | Ưu tiên | Ví dụ (Trúc Linh) |
|---|---|---|
| **Cương** — Tank / Đột kích | HP, Giáp, phá khiên & telegraph | *Thiết Trúc Vệ*: `+45%` HP, `+30%` Giáp, đòn đỡ phá được telegraph Elite |
| **Linh** — Hỗ trợ / Cộng hưởng | Tốc hồi chiêu, tầm buff, cộng hưởng hệ | *Trúc Tiêu Linh*: `-25%` hồi chiêu cho chủ nhân trong bán kính 4 ô |

Bảng đầy đủ cho từng quái: [`data/monsters.json`](../data/monsters.json).

### 6.3 Giữ thành quả
- Giữ nguyên **tên tự đặt** (nếu có).
- Giữ **≥ 80%** điểm Bond hiện tại — *không* reset về 0.
- Đổi nhánh ở sự kiện reset: **hoàn một phần** nguyên liệu cũ.

Lý do: tiến hoá phải là phần thưởng, không phải canh bạc. Người chơi casual
sẽ không dám bấm nút nếu sợ mất con quái đã nuôi 3 tiếng.

---

## 7. Ba vai trò đồng hành

| Vai trò | Hành vi AI | Đòn Cộng Hưởng (Bond ≥ 70) |
|---|---|---|
| **Tank** | Đứng trước chủ nhân `2` ô, kéo aggro quái gần nhất | Đỡ thay chủ nhân `1` đòn mỗi `15s` |
| **Công kích** | Dồn đòn vào mục tiêu đang khoá, giữ khoảng `1–3` ô | Khi chủ nhân dùng skill đúng hệ → thêm `1` đòn `80%` sát thương |
| **Hỗ trợ** | Bám sau `3` ô, ưu tiên nhặt đồ và buff | Hồi `8%` HP chủ nhân sau mỗi wave |

**Lệnh thủ công (`E`):** mọi vai trò đều dồn đòn vào mục tiêu đang khoá trong `3s`.
Ở mốc Cảnh Giác (<30) có `15%` nó lờ đi — và có bark trêu, không có thông báo lỗi.
