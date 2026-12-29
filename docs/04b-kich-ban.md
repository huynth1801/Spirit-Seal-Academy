# 04b — Kịch bản đầy đủ (dạng đọc)

> **FILE NÀY SINH TỰ ĐỘNG.** Đừng sửa tay.
> Nguồn: `data/dialogue/*.json` · Sinh lại: `python3 tools/export-script.py`
> Luật viết & giọng nhân vật: [`04-hoi-thoai.md`](./04-hoi-thoai.md)

## `act0_nhap_mon`

**Map:** `map0_truong_hoc` · **Kích hoạt:** khi vào map · **Bỏ qua được:** không · **~42s** · 11 node

<sub>`act0-hub.json`</sub>

- **Tiểu Mễ:** “Ngươi là Ngoại Sinh đúng không? Năm nay chỉ mình ngươi không mang họ môn phái.”
- **Tiểu Mễ:** “Ba hệ phái đều không nhận. Nghĩa là cả ba đều dạy được. Hay chứ?”
- **Ngoại Sinh:** “Thầy đâu?”
- **Tiểu Mễ:** “Ờ thì... đó là chuyện.”
- **Hiệu trưởng Tĩnh Trúc:** “Trúc rỗng ruột nên gió nào cũng qua được. Em cũng vậy.”
    - 📝 CÂU KHOÁ — Dạ Ảnh sẽ nhại nguyên văn ở a4_05. Đừng sửa một câu mà quên câu kia.
- **Hiệu trưởng Tĩnh Trúc:** “Đêm qua Đại Phong Ấn trên đỉnh núi nứt. Ba tiền bối lên bịt ấn.”
- **Hiệu trưởng Tĩnh Trúc:** “Không ai về. Trường giờ còn ta, em, và một đứa coi kho.”
- **Tiểu Mễ:** “Ơ, em có tên mà!”
- **Hiệu trưởng Tĩnh Trúc:** “Đi tìm họ. Mỗi người em cứu được sẽ trả lại trường một thứ đã mất.”
- **Ngoại Sinh:** “Bắt đầu từ đâu?”
- **Hiệu trưởng Tĩnh Trúc:** “Khói đỏ phía Rừng Tập Sự. Hỏa Lang rơi gần nhất, và nó ồn nhất.”
    - ⚙ `unlock_map:map1_rung_tap_su`

## `act0_tutorial_barks`

**Map:** `map0_truong_hoc` · **Kích hoạt:** khi tương tác · **Bỏ qua được:** có · **~30s** · 10 node

<sub>`act0-hub-tutorial.json`</sub>

- **Tiểu Mễ:** “Nhảy rồi ấn xuống là tụt qua bục gỗ. Bục đá thì đừng mơ.”
    - ⚙ `tutorial_shown:drop_through`
- **Tiểu Mễ:** “Ba nhát là hết combo. Nhát thứ tư là ngươi đang tự hở sườn.”
    - ⚙ `tutorial_shown:combo`
- **Tiểu Mễ:** “Giữ phím đánh để nén Ấn. Nén đủ thì nổ, nén non thì xịt.”
    - ⚙ `tutorial_shown:charge`
- **Tiểu Mễ:** “Phi tiêu tự hồi, đừng tiếc. Tiếc tiêu là tiếc máu đấy.”
    - ⚙ `tutorial_shown:kunai`
- **Tiểu Mễ:** “Quái còn khỏe thì ngọc dội ra ngay. Đánh cho nó mệt đã.”
- **Tiểu Mễ:** “Dưới một phần tư máu là ném được. Choáng nó thì rộng tay hơn.”
- **Tiểu Mễ:** “Ngọc Thu Phục không phải xích. Nó rửa Ám Khí thôi.”
- **Tiểu Mễ:** “Rửa xong, chịu theo hay không là tùy nó. Nên nhớ cho ăn.”
    - ⚙ `tutorial_shown:taming`
- **Tiểu Mễ:** “Ra trận tối đa hai con. Một đứa chịu đòn, một đứa ra đòn.”
- **Tiểu Mễ:** “Dư thì gửi Chuồng. Em trông, không mất con nào đâu. Chắc vậy.”
    - ⚙ `tutorial_shown:party`

## `act1_rung_tap_su`

**Map:** `map1_rung_tap_su` · **Kích hoạt:** khi vào map · **Bỏ qua được:** không · **~20s** · 5 node

<sub>`act1-rung-tap-su.json`</sub>

- **Tiểu Mễ:** “Thấy khói đỏ chưa? Dưới đó. Mà đừng lao xuống vội.”
- **Sư huynh Kiếm Hỏa — Hỏa Lang:** “ĐỪNG XUỐNG! Lồng này hút khí. Xuống là mất nửa nội lực, nhóc ạ.”
- **Ngoại Sinh:** “Vậy phá từ ngoài.”
- **Sư huynh Kiếm Hỏa — Hỏa Lang:** “...Ừ. Hai cột gỗ hai bên là chân ấn. Phá hết thì lồng tắt.”
- **[HỆ THỐNG]** `Mục tiêu: Phá 2 Cột Phong Ấn`
    - ⚙ `objective_set:break_seal_pillars`

## `act1_mid_pillar_1`

**Map:** `map1_rung_tap_su` · **Kích hoạt:** khi đạt mốc mục tiêu · **Bỏ qua được:** có · **~14s** · 3 node

<sub>`act1-rung-tap-su-mid.json`</sub>

- **Sư huynh Kiếm Hỏa — Hỏa Lang:** “Một cột rồi! Nhưng ấn gãy thì quái tỉnh. Nghe tiếng lá chưa?”
    - ⚙ `spawn_wave:forest_wave_2`
- **Sư huynh Kiếm Hỏa — Hỏa Lang:** “Nhóc, đừng đỡ bằng mặt. Đỡ bằng chân — né!”
- **Tiểu Mễ:** “Con sóc kia máu mỏng lắm. Đánh què rồi ném ngọc, đừng giết.”
    - ⚙ `hint_shown:capture_cuong_thu`

## `act1_boss_lang_am`

**Map:** `map1_rung_tap_su` · **Kích hoạt:** khi đạt mốc mục tiêu · **Bỏ qua được:** không · **~22s** · 5 node

<sub>`act1-rung-tap-su-boss.json`</sub>

- **Sư huynh Kiếm Hỏa — Hỏa Lang:** “Khoan. Con sói đó mang mùi của ta.”
- **Sư huynh Kiếm Hỏa — Hỏa Lang:** “Nó là Dư Ảnh. Một bản sao bị Ám Khí vẽ lại từ ta.”
- **Ngoại Sinh:** “Sao đánh?”
- **Sư huynh Kiếm Hỏa — Hỏa Lang:** “Bản sao chép cả tật xấu. Ta hay hụt nhịp sau nhát thứ ba.”
- **Sư huynh Kiếm Hỏa — Hỏa Lang:** “Đếm ba nhát vuốt. Rồi đánh vào đúng chỗ nó chần chừ.”
    - ⚙ `boss_start:lang_am`

## `act1_rescue`

**Map:** `map1_rung_tap_su` · **Kích hoạt:** khi hạ mục tiêu · **Bỏ qua được:** không · **~30s** · 8 node

<sub>`act1-rung-tap-su-rescue.json`</sub>

- **Sư huynh Kiếm Hỏa — Hỏa Lang:** “Hự... Ngoại sinh. Không môn phái.”
    - ⚙ `cage_break:hoa_lang`
- **Sư huynh Kiếm Hỏa — Hỏa Lang:** “Vậy mà phá ấn vì một người lạ. Sao không bỏ ta ở đó?”
- **Ngoại Sinh:** “Hiệu trưởng bảo đi tìm. Em đi.”
- **Sư huynh Kiếm Hỏa — Hỏa Lang:** “Khô khan y hệt bà ấy. Được. Ta dạy ngươi một chiêu.”
- **Sư huynh Kiếm Hỏa — Hỏa Lang:** “Đỡ đúng nhịp, trả lại gấp đôi. Gọi là Hỏa Phản.”
    - ⚙ `unlock_skill_branch_fire`
- **Sư huynh Kiếm Hỏa — Hỏa Lang:** “Và nhớ: lửa không dạy ai đứng yên.”
- **Sư huynh Kiếm Hỏa — Hỏa Lang:** “Ta về trường nhóm lại Lò Rèn. Ngươi lên Vách Đá.”
    - ⚙ `unlock_feature:forge`
- **Sư huynh Kiếm Hỏa — Hỏa Lang:** “Tiểu Diệp còn trên đó. Nó mà im ba ngày là chuyện lớn.”
    - ⚙ `unlock_map:map2_vach_da`

## `act2_vach_da`

**Map:** `map2_vach_da` · **Kích hoạt:** khi vào map · **Bỏ qua được:** không · **~20s** · 5 node

<sub>`act2-vach-da.json`</sub>

- **Ngoại Sinh:** “Tỷ Diệp?”
- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Dưới đó à? Nhìn lên đi. Ta ngồi đây ngắm cảnh ba ngày rồi.”
- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Ba công tắc gió. Bật đủ ba thì luồng khí thổi vỡ cái lồng này.”
- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Bục đá trơn đấy. Rơi thì đừng hét — xấu hổ lắm.”
- **[HỆ THỐNG]** `Mục tiêu: Kích hoạt 3 Công Tắc Gió`
    - ⚙ `objective_set:activate_wind_switches`

## `act2_mid_switch_2`

**Map:** `map2_vach_da` · **Kích hoạt:** khi đạt mốc mục tiêu · **Bỏ qua được:** có · **~16s** · 4 node

<sub>`act2-vach-da-mid.json`</sub>

- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Hai rồi. Cái thứ ba nằm sau màn thác.”
- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Đi xuyên nước, đừng đi vòng. Vòng là mất mười giây và một chân.”
- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Gió không đẩy người biết nương nó. Nhảy lúc luồng đang lên.”
    - ⚙ `hint_shown:wind_updraft`
- **Tiểu Mễ:** “Con Vũ Yến nhanh lắm. Nó chỉ đứng yên khi gió tắt — canh đó mà ném ngọc.”
    - ⚙ `hint_shown:capture_vu_yen`

## `act2_boss_cuong_phong_ung`

**Map:** `map2_vach_da` · **Kích hoạt:** khi đạt mốc mục tiêu · **Bỏ qua được:** không · **~18s** · 4 node

<sub>`act2-vach-da-boss.json`</sub>

- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “A. Con ưng. Dư Ảnh của ta đấy.”
- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Nó ném tiêu giỏi hơn ta một chút. Hơi khó chịu.”
- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Nó bổ nhào ba lần rồi mới nghỉ. Đếm đi.”
- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Lần thứ ba là lúc duy nhất nó chạm đất. Và đứng yên.”
    - ⚙ `boss_start:cuong_phong_ung`

## `act2_rescue`

**Map:** `map2_vach_da` · **Kích hoạt:** khi hạ mục tiêu · **Bỏ qua được:** không · **~34s** · 10 node

<sub>`act2-vach-da-rescue.json`</sub>

- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Ba ngày. Ngươi đến đúng lúc ta hết chuyện để nghĩ.”
    - ⚙ `cage_break:phong_diep`
- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Hỏa Lang nói gì về ta? Đừng trả lời. Ta đoán được.”
- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Này. Ngươi đeo cả ấn Hỏa lẫn tiêu Phong.”
- **Ngoại Sinh:** “Không ai cấm.”
- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Người thường chọn một. Tổ Sư thì mang cả ba.”
    - 📝 GIEO TWIST — lần đầu Tổ Sư được nhắc. Giữ giọng tỉnh bơ, không nhấn nhá.
- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Rồi ông ấy tự nhốt mình trên cái đỉnh ngươi đang nhắm tới.”
- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Ta không cản. Chỉ nhắc: nhớ mang theo ai đó.”
    - 📝 Đây là câu gài cho payoff Bond ở a4_12. Bond cao → ending ấm hơn.
- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Cầm lấy. Lướt một cái là né được mọi thứ, nếu đúng nhịp.”
    - ⚙ `unlock_skill_branch_wind`
- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Ta mở lại Bãi Tập Thả Diều. Quái bay bắt dễ hơn sau khi tập ở đó.”
    - ⚙ `unlock_feature:kite_yard`
- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Thầy Vân ở Mật Thất Cổ. Thầy ấy... không chờ được cứu đâu.”
    - ⚙ `unlock_map:map3_mat_that`

## `act3_mat_that`

**Map:** `map3_mat_that` · **Kích hoạt:** khi vào map · **Bỏ qua được:** không · **~30s** · 8 node

<sub>`act3-mat-that.json`</sub>

- **Thầy Lôi Thuật — Lôi Vân:** “Đừng lại gần. Cái lồng này là ta tự dựng.”
- **Tiểu Mễ:** “Hả? Thầy tự nhốt mình á?”
- **Thầy Lôi Thuật — Lôi Vân:** “Ta làm nứt Đại Phong Ấn. Rút khí ấn để cứu một học trò.”
- **Thầy Lôi Thuật — Lôi Vân:** “Nó vẫn chết.”
    - 📝 Giữ node này riêng một bong bóng. Khoảng lặng 1.2s trước khi sang node sau.
- **Thầy Lôi Thuật — Lôi Vân:** “Phong ấn này chỉ mở được từ bên ngoài. Ta cố ý để vậy.”
- **Ngoại Sinh:** “Em mở.”
- **Thầy Lôi Thuật — Lôi Vân:** “...Thì dẫn quái vào ba vùng dẫn sét. Sét xả thì ấn mỏng.”
- **[HỆ THỐNG]** `Mục tiêu: Dẫn quái vào 3 Vùng Dẫn Sét`
    - ⚙ `objective_set:lure_to_conduits`

## `act3_mid_conduit_2`

**Map:** `map3_mat_that` · **Kích hoạt:** khi đạt mốc mục tiêu · **Bỏ qua được:** có · **~18s** · 5 node

<sub>`act3-mat-that-mid.json`</sub>

- **Thầy Lôi Thuật — Lôi Vân:** “Sét không đi thẳng. Nó đi chỗ dễ nhất.”
- **Thầy Lôi Thuật — Lôi Vân:** “Đứng cạnh quái cho nó bám theo. Rồi bước ra. Sét chọn nó.”
    - ⚙ `hint_shown:conduit_lure`
- **Thầy Lôi Thuật — Lôi Vân:** “Nén ấn. Thả. Đừng nén quá tay — nổ trong tay thì tự choáng.”
- **Tiểu Mễ:** “Con Tĩnh Điện Linh tàng hình đấy! Chỉ hiện khi đứng trong vùng sét.”
- **Tiểu Mễ:** “Hiếm lắm. Ném ngọc thường là phí. Để dành Ngọc Tinh Anh.”
    - ⚙ `hint_shown:capture_tinh_dien_linh`

## `act3_boss_loi_giap_ve`

**Map:** `map3_mat_that` · **Kích hoạt:** khi đạt mốc mục tiêu · **Bỏ qua được:** không · **~20s** · 4 node

<sub>`act3-mat-that-boss.json`</sub>

- **Thầy Lôi Thuật — Lôi Vân:** “Nó là ta của đêm đó. Đầy khí, và không còn nghĩ.”
- **Ngoại Sinh:** “Giáp dày quá.”
- **Thầy Lôi Thuật — Lôi Vân:** “Giáp nó nứt sau mỗi lần phóng sét. Hai nhịp thở thôi.”
- **Thầy Lôi Thuật — Lôi Vân:** “Đợi. Đừng tham. Ta tham nên mới ngồi trong cái lồng này.”
    - ⚙ `boss_start:loi_giap_ve`

## `act3_rescue`

**Map:** `map3_mat_that` · **Kích hoạt:** khi hạ mục tiêu · **Bỏ qua được:** không · **~38s** · 9 node

<sub>`act3-mat-that-rescue.json`</sub>

- **Thầy Lôi Thuật — Lôi Vân:** “Em mở ấn rồi. Vậy là em gánh cả lỗi của ta.”
    - ⚙ `cage_break:loi_van`
- **Ngoại Sinh:** “Em chỉ mở cửa. Thầy tự bước ra.”
- **Thầy Lôi Thuật — Lôi Vân:** “...Ừ.”
    - 📝 Khoảng lặng 1.5s. Đây là nhịp quan trọng nhất của Màn 3 — đừng rút ngắn.
- **Thầy Lôi Thuật — Lôi Vân:** “Lò Luyện Ấn ở hậu viện. Ta mở lại. Em chế được ngọc ở đó.”
    - ⚙ `unlock_feature:seal_forge`
- **Thầy Lôi Thuật — Lôi Vân:** “Và cầm lấy thuật nén. Nén đúng thì quái đứng im ba nhịp.”
    - ⚙ `unlock_skill_branch_thunder`
- **Thầy Lôi Thuật — Lôi Vân:** “Quái hệ Lôi giờ bắt được. Chúng sợ sét, nhưng theo người biết dừng tay.”
    - ⚙ `unlock_taming:thunder`
- **Ngoại Sinh:** “Trên đỉnh có gì?”
- **Thầy Lôi Thuật — Lôi Vân:** “Thứ trong ấn không phải yêu quái.”
- **Thầy Lôi Thuật — Lôi Vân:** “Nó là người đầu tiên của trường này. Và nó vẫn nhớ tên từng ai.”
    - ⚙ `unlock_map:map4_dinh_phong_an`

## `act4_dinh_phong_an`

**Map:** `map4_dinh_phong_an` · **Kích hoạt:** khi vào map · **Bỏ qua được:** không · **~52s** · 14 node

<sub>`act4-dinh-phong-an.json`</sub>

- **Hiệu trưởng Tĩnh Trúc:** “Em lên được. Ba người kia về cả rồi chứ?”
- **Ngoại Sinh:** “Cả ba. Đang giữ cổng dưới.”
- **Hiệu trưởng Tĩnh Trúc:** “Tốt. Vậy trường đủ người để đứng mà không cần ta.”
- **Ngoại Sinh:** “Cô nói gì vậy?”
- **Dạ Ảnh — Tổ Sư Thiên Ấn:** “Trúc rỗng ruột. Gió nào cũng qua được. Cả ta cũng qua.”
    - ⚙ `boss_reveal:da_anh` · 📝 CALLBACK a0_05 — Dạ Ảnh nhại nguyên văn câu của Tĩnh Trúc. Nếu sửa a0_05 thì phải sửa câu này.
- **Hiệu trưởng Tĩnh Trúc:** “Tổ Sư. Ngài vẫn nhớ câu đó.”
- **Dạ Ảnh — Tổ Sư Thiên Ấn:** “Ta nhớ hết. Sáu mươi năm có gì nhiều để quên đâu.”
- **Dạ Ảnh — Tổ Sư Thiên Ấn:** “Ta học cả ba hệ. Không ai dạy ta cách dừng.”
- **Dạ Ảnh — Tổ Sư Thiên Ấn:** “Nên ta tự nhốt mình. Mỗi sáu mươi năm ấn mỏng đi, ta lại gõ cửa.”
- **Dạ Ảnh — Tổ Sư Thiên Ấn:** “Đứa nhỏ này cũng mang cả ba. Ngươi thấy quen không, Tĩnh Trúc?”
- **Hiệu trưởng Tĩnh Trúc:** “Thấy.”
- **Hiệu trưởng Tĩnh Trúc:** “Nhưng nó không đi một mình. Ngài thì có.”
    - 📝 PAYOFF của a2_r07 và cả hệ thống Bond. Nếu Bond cao nhất >= 120, dùng biến thể a4_12b.
- **Hiệu trưởng Tĩnh Trúc:** “Nhưng nó dắt theo cả một bầy. Ngài thì chưa từng.”
    - 📝 BIẾN THỂ — chỉ phát khi maxBond >= 120 (mốc Huyết Ấn). Engine chọn a4_12 hoặc a4_12b, không chạy cả hai.
- **Dạ Ảnh — Tổ Sư Thiên Ấn:** “Vậy thì để ta xem cái bầy đó giữ được nó bao lâu.”
    - ⚙ `boss_start:da_anh_phase1`

## `act4_phase_2`

**Map:** `map4_dinh_phong_an` · **Kích hoạt:** khi đạt mốc mục tiêu · **Bỏ qua được:** không · **~24s** · 5 node

<sub>`act4-dinh-phong-an-phase2.json`</sub>

- **Dạ Ảnh — Tổ Sư Thiên Ấn:** “Ba tiền bối của ngươi là bản sao ta vẽ dở.”
- **Dạ Ảnh — Tổ Sư Thiên Ấn:** “Đây mới là bản gốc.”
    - ⚙ `boss_phase:2`
- **Hiệu trưởng Tĩnh Trúc:** “Ba cái ấn trên lưng ngài ấy. Phá hết là xong.”
    - ⚙ `objective_set:break_back_seals`
- **Hiệu trưởng Tĩnh Trúc:** “Ta giữ chân. Em đánh. Đừng quay lại nhìn ta.”
- **Ngoại Sinh:** “Em không hứa.”

## `act4_ending`

**Map:** `map4_dinh_phong_an` · **Kích hoạt:** khi hạ mục tiêu · **Bỏ qua được:** không · **~50s** · 13 node

<sub>`act4-dinh-phong-an-ending.json`</sub>

- **Dạ Ảnh — Tổ Sư Thiên Ấn:** “...Ngươi dừng được.”
    - ⚙ `boss_defeated:da_anh`
- **Dạ Ảnh — Tổ Sư Thiên Ấn:** “Không phải vì ngươi mạnh hơn ta. Vì có người gọi ngươi về.”
- **Dạ Ảnh — Tổ Sư Thiên Ấn:** “Ta không có ai gọi. Sáu mươi năm, không một tiếng.”
- **Ngoại Sinh:** “...”
    - ▸ *lựa chọn:* "Giờ có rồi." → `ending_tone:warm`
    - ▸ *lựa chọn:* "Ngài tự bịt tai thôi." → `ending_tone:cold`
    - ▸ *lựa chọn:* (Im lặng chìa tay) → `ending_tone:quiet`
    - 📝 Lựa chọn chỉ đổi 1 câu đáp của Dạ Ảnh và tint hậu cảnh. KHÔNG rẽ nhánh kết — casual, không phạt người chơi.
- **Hiệu trưởng Tĩnh Trúc:** “Về lớp đi, Tổ Sư. Chỗ ngài vẫn còn.”
- **Dạ Ảnh — Tổ Sư Thiên Ấn:** “Lớp nào nhận một cái bóng?”
- **Hiệu trưởng Tĩnh Trúc:** “Trường này nhận cả đứa không mang họ. Thì nhận được ngài.”
- **Sư huynh Kiếm Hỏa — Hỏa Lang:** “Nhóc! Còn sống không đấy? Bọn ta phá xong cổng dưới rồi!”
- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Nó sống. Nghe tiếng thở là biết. Thở như trâu.”
- **Thầy Lôi Thuật — Lôi Vân:** “Ấn đã liền. Nhưng sáu mươi năm nữa, ai đó phải đứng đây.”
- **Hiệu trưởng Tĩnh Trúc:** “Thì dạy. Đó là việc của trường học.”
- **Tiểu Mễ:** “Vậy ai dọn Chuồng? Em không dọn một mình nữa đâu!”
- **[HỆ THỐNG]** `Mở khóa: Thức Tỉnh Hệ Phái · Tái Đấu Thủ Lĩnh · Sổ Tay Anh Hùng`
    - ⚙ `unlock_feature:awakening,elite_rematch,hero_codex`

## `systemic_barks`

**Map:** `any` · **Kích hoạt:** bark hệ thống · **Bỏ qua được:** có · **~4s** · 14 node

<sub>`systemic.json`</sub>

- **Tiểu Mễ:** “Ngọc dội ra rồi! Nó đang cuồng — lùi lại ba nhịp!”
    - ⚙ `enemy_enrage:3000ms`
- **Tiểu Mễ:** “Nó chịu theo rồi. Nhớ cho ăn, đừng để nó nhớ Ám Khí.”
- **Tiểu Mễ:** “Còn khỏe thế kia ném gì? Phí cả viên ngọc.”
- **Tiểu Mễ:** “Hai con là hết chỗ. Con mới ta gửi về Chuồng nhé.”
    - ⚙ `send_to_stable`
- **Tiểu Mễ:** “Nó bắt đầu nhặt đồ hộ ngươi. Đừng quen tay sai vặt.”
    - ⚙ `bond_tier:quen_thuoc`
- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Nó đánh cùng nhịp với ngươi rồi đấy. Hiếm lắm.”
    - ⚙ `bond_tier:dong_dieu`
- **Sư huynh Kiếm Hỏa — Hỏa Lang:** “Nó vừa đỡ đòn thay ngươi. Lần sau đỡ lại đi, nhóc.”
    - ⚙ `bond_tier:huyet_an`
- **Tiểu Mễ:** “Nó gục ba lần rồi. Bãi này quá cấp — đừng ép nữa.”
- **Thầy Lôi Thuật — Lôi Vân:** “Nó đang đổi hình. Chọn đường đi: cứng như đá, hay mềm như khí.”
    - ⚙ `open_ui:evolution`
- **Thầy Lôi Thuật — Lôi Vân:** “Tên cũ giữ nguyên. Nó vẫn là nó, chỉ lớn hơn.”
- **Thầy Lôi Thuật — Lôi Vân:** “Chưa đủ thân. Ép tiến hóa thì chỉ được cái xác to.”
- **Tiểu Mễ:** “Về trường nghỉ đi. Quái không chạy đâu mà vội.”
    - ⚙ `return_to_hub`
- **Tiểu Mễ:** “Khí ở đây đặc hơn rồi. Có Elite. Chạy hay đánh, tự quyết.”
- **Tỷ tỷ Phi Tiêu Phong — Phong Diệp:** “Ba con Dư Ảnh quay lại rồi. Lần này bắt được đấy.”
    - ⚙ `unlock_taming:du_anh`

---

**Tổng: 18 scene · 137 node thoại.**
