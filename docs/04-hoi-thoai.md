# 04 — Hội thoại: luật viết & giọng nhân vật

> Kịch bản đầy đủ dạng đọc: [`04b-kich-ban.md`](./04b-kich-ban.md) — **file đó sinh tự động**,
> đừng sửa tay. Nguồn sự thật là `data/dialogue/*.json`.

---

## 1. Luật cứng (validator chặn tự động)

| # | Luật | Vì sao | Ai kiểm |
|---|---|---|---|
| R1 | **Tối đa 18 từ / bong bóng** | Người chơi web casual không đọc đoạn văn | `tools/validate-dialogue.py` |
| R2 | `nextId` phải trỏ tới node có thật trong cùng scene | Thoại đứt giữa chừng = kẹt game | validator |
| R3 | Mỗi scene phải có ≥1 node `nextId: null` | Không có lối thoát = treo | validator |
| R4 | `speaker` phải tồn tại trong `characters.json` | Sai khoá = không có chân dung | validator |
| R5 | `dialogueId` duy nhất trên toàn bộ dự án | Trùng ID = save game trỏ nhầm | validator |
| R6 | `triggerEvent` theo dạng `verb:target` | Để engine parse được | validator (cảnh báo) |
| R7 | Luôn có nút `Skip`; chỉ khoá ở **lần đầu** nếu scene < 5s | Người cày lại không bị giam | review tay |

```bash
python3 tools/validate-dialogue.py data    # chạy trong pre-commit
```

---

## 2. Luật mềm (review tay)

### R8 — Người chơi không bao giờ nói quá 10 từ
Ngoại Sinh nói cụt. Không giải thích cảm xúc. Người chơi tự điền vào khoảng trống.

> *"Vậy phá từ ngoài."* · *"Em chỉ mở cửa. Thầy tự bước ra."* · *"Em không hứa."*

Cần giải thích dài → **cho Tiểu Mễ nói**. Đó là lý do nhân vật này tồn tại.

### R9 — Mọi tutorial đi qua miệng Tiểu Mễ
Không bao giờ hiện bảng hướng dẫn khô. So sánh:

| Đừng | Hãy |
|---|---|
| "Nhấn ↓ + Space để rơi xuống bục gỗ." | *"Nhảy rồi ấn xuống là tụt qua bục gỗ. Bục đá thì đừng mơ."* |
| "Máu địch phải dưới 25% mới bắt được." | *"Quái còn khỏe thì ngọc dội ra ngay. Đánh cho nó mệt đã."* |

### R10 — Mỗi tiền bối tự khai điểm yếu Dư Ảnh của mình
Đó là cách họ *dạy*, và là lý do họ đáng được cứu.
Thoại boss = **thông tin chiến thuật**, không phải lời trang trí.

### R11 — Dạ Ảnh không bao giờ nói câu của chính nó
Mọi lời nó nói đều là nhại ai đó. Câu ra mắt `a4_05` nhại nguyên văn `a0_05`
của Tĩnh Trúc. **Sửa một câu thì phải sửa câu kia** — cả hai node đều có `note` cảnh báo.

### R12 — Không ai gọi Ám Khí là "cái ác"
Nó là thứ rỉ ra, như nước thấm tường.

### R13 — Khoảng lặng là một câu thoại
Ba node sau **không được gộp** vào node khác, và có `note` ghi rõ thời gian lặng:

| Node | Câu | Lặng |
|---|---|---|
| `a3_04` | *"Nó vẫn chết."* | 1.2s |
| `a3_r03` | *"...Ừ."* | 1.5s |
| `a4_11` | *"Thấy."* | — |

---

## 3. Giọng từng nhân vật

| Nhân vật | Giọng | Câu mẫu | Tuyệt đối không |
|---|---|---|---|
| **Ngoại Sinh** | Cụt, ≤10 từ, thực dụng | *"Thầy đâu?"* | Giải thích cảm xúc; nói 2 câu liền |
| **Tiểu Mễ** | Liếng thoắng, hay bị ngắt | *"Ơ, em có tên mà!"* | Nói giọng nghiêm; đọc số liệu |
| **Hỏa Lang** | To tiếng, cộc, thương kiểu mắng | *"Đỡ bằng chân — né!"* | Nói nhỏ nhẹ; dài dòng |
| **Phong Diệp** | Tỉnh bơ, trêu, bỏ lửng | *"Rơi thì đừng hét — xấu hổ lắm."* | Lo lắng ra mặt; nhấn nhá |
| **Lôi Vân** | Ngắn, kỹ thuật, nhiều lặng | *"Nó vẫn chết."* | Tự bào chữa; nói quá 2 câu liền |
| **Tĩnh Trúc** | Điềm, ví von bằng trúc | *"Thì dạy. Đó là việc của trường học."* | Giải thích twist sớm |
| **Dạ Ảnh** | Chậm, lịch sự, **nhại** | *"Trúc rỗng ruột. Cả ta cũng qua."* | Gào thét; đe doạ trực tiếp |

---

## 4. Cấu trúc dữ liệu

```jsonc
{
  "sceneId": "act1_rescue",
  "map": "map1_rung_tap_su",
  "act": 1,
  "trigger": "onDefeat",        // onEnter | onObjective | onDefeat | onInteract | onSystem
  "skippable": false,
  "estimatedSeconds": 30,
  "nodes": [
    {
      "dialogueId": "a1_r05",
      "speaker": "hoa_lang",            // khoá trong characters.json, hoặc "system"
      "portraitTint": "#FF6B3D",        // null = dùng màu mặc định của nhân vật
      "line": "Đỡ đúng nhịp, trả lại gấp đôi. Gọi là Hỏa Phản.",
      "nextId": "a1_r06",               // null = node cuối
      "triggerEvent": "unlock_skill_branch_fire",
      "note": "ghi chú cho người viết, engine bỏ qua"
    }
  ]
}
```

**Mở rộng `choices`** (chỉ dùng 1 lần, ở `a4_e04`): khi có `choices` thì `nextId` bị bỏ qua.
Lựa chọn trong game casual chỉ nên đổi **giọng**, không rẽ nhánh kết — không phạt người chơi
vì chọn "sai".

### Quy ước `triggerEvent`
| Verb | Ví dụ | Nghĩa |
|---|---|---|
| `objective_set` | `objective_set:break_seal_pillars` | Đặt mục tiêu HUD |
| `unlock_map` | `unlock_map:map2_vach_da` | Mở map |
| `unlock_skill_branch_*` | `unlock_skill_branch_fire` | Mở nhánh skill |
| `unlock_feature` | `unlock_feature:seal_forge` | Mở khu ở Hub |
| `unlock_taming` | `unlock_taming:thunder` | Mở quyền bắt theo hệ |
| `boss_start` / `boss_phase` / `boss_defeated` | `boss_phase:2` | Điều khiển pha boss |
| `spawn_wave` | `spawn_wave:forest_wave_2` | Gọi wave quái |
| `hint_shown` / `tutorial_shown` | `tutorial_shown:taming` | Đánh dấu đã dạy (không dạy lại) |
| `bond_tier` | `bond_tier:huyet_an` | Báo lên mốc Bond |
| `ending_tone` | `ending_tone:warm` | Đổi tint hậu cảnh ở kết |

---

## 5. Quốc tế hoá

Toàn bộ text nằm trong JSON, không hardcode trong TS. Khi dịch:
- Giữ nguyên `dialogueId`, `nextId`, `triggerEvent`, `speaker`.
- Dịch **chỉ** `line` và `choices[].label`.
- **R1 (18 từ) áp theo từng ngôn ngữ** — tiếng Anh thường ngắn hơn tiếng Việt
  khoảng 20%, nên bản dịch gần như luôn lọt. Vẫn chạy validator cho từng locale.
- Cấu trúc thư mục khi có locale thứ hai: `data/dialogue/<locale>/*.json`,
  mặc định `vi`.

---

## 6. Thống kê hiện tại

| | |
|---|---|
| Scene | 18 |
| Node thoại | 137 |
| Loại `triggerEvent` | 49 |
| Node vượt 18 từ | **0** |
| `nextId` gãy | **0** |

Cập nhật lại bằng: `python3 tools/validate-dialogue.py data`
