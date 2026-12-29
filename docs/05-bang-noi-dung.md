# 05 — Bảng nội dung & cân bằng

Nguồn số liệu máy đọc: [`data/monsters.json`](../data/monsters.json) ·
[`data/characters.json`](../data/characters.json)

---

## 1. Quái theo map

### Map 1 — Rừng Tập Sự
| Quái | Hệ | Hiếm | Vai | HP | ATK | DEF | SPD | Telegraph |
|---|---|---|---|--:|--:|--:|--:|---|
| Cuồng Thử | — | Thường | Công kích | 70 | 14 | 4 | 140 | rùng mình `0.25s` rồi lao thẳng |
| Trúc Linh | Phong | Thường | Tank | 120 | 8 | 12 | 70 | cúi người `0.4s`, dựng thân trúc đỡ |
| Diệm Huỳnh | Hỏa | **Tinh Anh** | Hỗ trợ | 90 | 10 | 6 | 100 | sáng rực `0.5s` rồi thả đốm hình quạt |
| **Lang Ám** | Ám | Dư Ảnh | Mini-boss | 650 | 22 | 14 | 120 | combo 3 vuốt → **hở `0.6s` sau nhát 3** |

### Map 2 — Vách Đá Thác Nước
| Quái | Hệ | Hiếm | Vai | HP | ATK | DEF | SPD | Telegraph |
|---|---|---|---|--:|--:|--:|--:|---|
| Phong Diều | Phong | Thường | Công kích | 85 | 12 | 5 | 150 | dừng trên không `0.4s` rồi bổ nhào |
| Thạch Hầu | — | Thường | Tank | 160 | 11 | 18 | 80 | giơ tay `0.5s`, ném đá cầu vồng |
| Vũ Yến | Phong | **Tinh Anh** | Hỗ trợ | 95 | 13 | 7 | 165 | bay theo luồng gió, **chỉ đứng yên khi gió tắt** |
| **Cuồng Phong Ưng** | Ám | Dư Ảnh | Mini-boss | 820 | 26 | 15 | 170 | bổ nhào ×3 → **lần 3 chạm đất `1.2s`** |

### Map 3 — Mật Thất Cổ
| Quái | Hệ | Hiếm | Vai | HP | ATK | DEF | SPD | Telegraph |
|---|---|---|---|--:|--:|--:|--:|---|
| Lôi Thử | Lôi | Thường | Công kích | 95 | 16 | 6 | 145 | chạy zigzag, để vệt tĩnh điện `2s` |
| Ấn Quỷ | Ám | Thường | Tank | 150 | 15 | 16 | 60 | dựng khiên ấn — **chỉ Nén Ấn / nhánh Cương phá được** |
| Tĩnh Điện Linh | Lôi | **Hiếm** | Hỗ trợ | 110 | 18 | 9 | 120 | vô hình `2s`; **chỉ lộ trong Vùng Dẫn Sét** |
| **Lôi Giáp Vệ** | Ám | Dư Ảnh | Mini-boss | 950 | 28 | 22 | 95 | nén sét `1.5s` → phóng → **giáp nứt `2.5s`** |

### Map 4 — Đỉnh Phong Ấn
| | Hệ | HP pha 1 | HP pha 2 | ATK | DEF | SPD |
|---|---|--:|--:|--:|--:|--:|
| **Dạ Ảnh** | Ám | 1400 | 1800 | 32 | 20 | 110 |

Pha 1: sao chép lần lượt Hỏa Lang → Phong Diệp → Lôi Vân, mỗi bộ `25s`.
Pha 2: trộn cả ba; phá `3` ấn sau lưng trong cửa sổ `4s` mỗi `20s` do Tĩnh Trúc tạo.

> **Luật chung cho mọi Dư Ảnh:** đều có một cửa sổ hở sau chuỗi đòn.
> Đó không phải tiện tay cân bằng — đó là *chỗ con người do dự*, thứ bản sao không có.
> *(xem [cốt truyện §4](./01-cot-truyen.md))*

---

## 2. Nguyên liệu

| Nguyên liệu | Rơi ở | Dùng để |
|---|---|---|
| Mảnh Mộc | Map 1 | Tiến hoá Bậc 2 nhánh cơ bản |
| Mảnh Hỏa | Map 1 (Elite) | Node Hỏa Bậc 2, tiến hoá nhánh Cương hệ Hỏa |
| Mảnh Phong | Map 2 | Node Phong Bậc 2, tiến hoá hệ Phong |
| Mảnh Lôi | Map 3 | Node Lôi Bậc 2, chế Ngọc Tinh Anh |
| Đá Nâng Cấp | Elite + rương ẩn mọi map | Mọi bậc tiến hoá |
| Mảnh Thức Tỉnh | Tái đấu Boss/Elite (sau Màn 4) | Thức Tỉnh, đổi hệ chủ (`3` mảnh) |

### Ngọc Thu Phục
| Ngọc | Hệ số | Lấy ở đâu |
|---|--:|---|
| Ngọc Thường | ×1.00 | Rơi thường xuyên mọi map |
| Ngọc Tinh Anh | ×1.35 | Chế ở Lò Luyện Ấn (mở sau Màn 3) |
| Ấn Phong Hệ | ×1.60 | Lò Luyện Ấn — **tụt về ×1.00 nếu ném sai hệ** |

---

## 3. Đường cong tiến độ

| Mốc | Giờ chơi ước tính | Level player | Quái sở hữu | Nhánh skill |
|---|--:|--:|--:|---|
| Hết Màn 1 | 0.5 | 3 | 1–2 | Hỏa Bậc 1 |
| Farm Map 1 | 1.0 | 5 | 3–4 | Hỏa Bậc 1 đủ 3 node |
| Hết Màn 2 | 1.5 | 7 | 4–6 | + Phong Bậc 1 |
| Hết Màn 3 | 2.5 | 10 | 6–9 | + Lôi Bậc 1, bắt đầu Bậc 2 |
| Hết Màn 4 | 3.5 | 13 | 9–12 | 2 nhánh có Bậc 2 đầy |
| Nội dung cuối | 6+ | 18 | 15+ | Thức Tỉnh + tái đấu Elite |

**Hai cổng chặn cố ý:**
1. **Tiến hoá Bậc 2 cần Bond ≥ 70** → buộc người chơi *dùng* quái, không chỉ nhốt Chuồng.
2. **Tiến hoá Bậc 3 cần Bond ≥ 120** → chỉ đạt được sau nhiều lượt chơi cùng một con.
   Đây là thứ giữ người chơi quay lại, và là lý do câu thoại `a4_12b` có sức nặng.

---

## 4. Kinh tế một lượt chơi (Map 1, ~4 phút)

| Thu | Số lượng |
|---|---|
| Mảnh Mộc | 6–10 |
| Đá Nâng Cấp | 0–1 (1 chắc chắn nếu hạ Elite) |
| Ngọc Thường | 2–3 |
| Bond cho quái đi cùng | `+2` qua màn, `+5` nếu hạ Elite |
| EXP player | ~`35%` của một level ở Lv.3–5 |

| Chi | Số lượng |
|---|---|
| Ngọc ném (trung bình) | 1–2 viên/lần bắt thành công quái Thường |
| Không có phí hồi sinh | — *(casual: gục thì về Hub, không mất đồ)* |

**Chốt:** một lượt chơi luôn *dương* về nguyên liệu. Người chơi casual không bao giờ
cảm thấy "chơi xong còn nghèo hơn lúc vào". Mọi thứ trừng phạt trong game này
đều là **mất thời gian**, không phải **mất tài sản**.

---

## 5. Danh sách kiểm trước khi coi là "xong Giai đoạn 1"

- [ ] `python3 tools/validate-dialogue.py data` → 0 lỗi
- [ ] Mọi quái Map 1 có telegraph ≥ `0.35s` + âm báo *(hợp đồng telegraph, [gameplay §2.4](./02-gameplay.md))*
- [ ] `captureRateBp` có unit test: biên `5%`/`95%`, ngưỡng HP, cộng dồn hệ+trạng thái, Ấn Phong Hệ sai hệ
- [ ] `applyBond` có unit test: **không tụt dưới `bondFloor`** *(luật phanh, [gameplay §5.2](./02-gameplay.md))*
- [ ] RNG có seed — không còn `Math.random()` nào trong `src/sim/`
- [ ] Cùng `runSeed` + cùng chuỗi input → cùng kết quả, chạy 2 lần
- [ ] Người lạ chơi 5 phút cứu được Hỏa Lang và **giải thích được** Hỏa Phản làm gì

> Ba gạch đầu dòng về test và RNG là thứ dễ bỏ qua nhất và đắt nhất khi sửa muộn.
> Công thức bắt quái + Bond là **toàn bộ** phần "chơi lâu" của game này — sai một
> dấu chia ở đó thì không ai biết, cho tới khi người chơi than "sao bắt mãi không được".
