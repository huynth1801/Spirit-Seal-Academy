#!/usr/bin/env python3
"""Sinh map Tiled JSON cho Map 0 (Trường Học) và Map 1 (Rừng Tập Sự).

Vì sao sinh bằng script chứ không vẽ tay trong Tiled: nhịp màn chơi nằm trong
docs/03-man-choi.md theo MỐC GIÂY, nên toạ độ cột ấn / boss / lồng phải suy ra từ
nhịp đó. Sửa nhịp -> chạy lại script -> map khớp tài liệu. Vẽ tay thì hai thứ trôi xa nhau.

Chạy: python3 tools/make-maps.py public/assets/maps
"""
from __future__ import annotations
import json, os, sys

T = 16
TILESET = "tileset.png"
TILESET_COLS, TILESET_COUNT = 20, 240

# Chỉ số tile (0-based trong ảnh). GID = chỉ số + firstgid(1).
GRASS_L, GRASS_M, GRASS_R = 67, 68, 70
DIRT = 109
WOOD = 4
WOOD_L, WOOD_R = 3, 6
BARK_T, BARK_B = 153, 173
TUFT, BUSH, CRATE = 124, 121, 148

SOLID = {GRASS_L, GRASS_M, GRASS_R, DIRT}
ONEWAY = {WOOD, WOOD_L, WOOD_R}


class Map:
    def __init__(self, name: str, w: int, h: int) -> None:
        self.name, self.w, self.h = name, w, h
        self.collision = [0] * (w * h)   # tầng va chạm: SOLID / ONEWAY
        self.main = [0] * (w * h)        # tầng trang trí phía sau
        self.objects: list[dict] = []

    def _set(self, layer: list[int], x: int, y: int, idx: int) -> None:
        if 0 <= x < self.w and 0 <= y < self.h:
            layer[y * self.w + x] = idx + 1  # firstgid = 1

    def ground(self, x0: int, x1: int, top: int) -> None:
        """Nền đặc từ hàng `top` xuống đáy map, mặt trên phủ cỏ."""
        for x in range(x0, x1):
            cap = GRASS_L if x == x0 else GRASS_R if x == x1 - 1 else GRASS_M
            self._set(self.collision, x, top, cap)
            for y in range(top + 1, self.h):
                self._set(self.collision, x, y, DIRT)

    def platform(self, x0: int, x1: int, y: int) -> None:
        """Bục gỗ một chiều — tụt xuống được bằng Xuống + Nhảy."""
        for x in range(x0, x1):
            idx = WOOD_L if x == x0 else WOOD_R if x == x1 - 1 else WOOD
            self._set(self.collision, x, y, idx)

    def decor(self, x: int, y: int, idx: int) -> None:
        self._set(self.main, x, y, idx)

    def tree(self, x: int, y_bottom: int, height: int) -> None:
        for i in range(height):
            self._set(self.main, x, y_bottom - i, BARK_B if i == 0 else BARK_T)

    def obj(self, name: str, kind: str, tx: float, ty: float, **props: object) -> None:
        self.objects.append({
            "id": len(self.objects) + 1,
            "name": name,
            "type": kind,
            "x": tx * T,
            "y": ty * T,
            "width": T,
            "height": T,
            "visible": True,
            "rotation": 0,
            "point": True,
            "properties": [{"name": k, "type": _tiled_type(v), "value": v} for k, v in props.items()],
        })

    def to_tiled(self) -> dict:
        def layer(lid: int, lname: str, data: list[int]) -> dict:
            return {"id": lid, "name": lname, "type": "tilelayer", "visible": True, "opacity": 1,
                    "x": 0, "y": 0, "width": self.w, "height": self.h, "data": data}
        return {
            "compressionlevel": -1, "infinite": False, "orientation": "orthogonal",
            "renderorder": "right-down", "tiledversion": "1.10.2", "type": "map", "version": "1.10",
            "width": self.w, "height": self.h, "tilewidth": T, "tileheight": T,
            "nextlayerid": 4, "nextobjectid": len(self.objects) + 1,
            "properties": [{"name": "mapId", "type": "string", "value": self.name}],
            "tilesets": [{
                "firstgid": 1, "name": "sunnyland", "image": f"../tiles/{TILESET}",
                "imagewidth": TILESET_COLS * T, "imageheight": (TILESET_COUNT // TILESET_COLS) * T,
                "tilewidth": T, "tileheight": T, "columns": TILESET_COLS,
                "tilecount": TILESET_COUNT, "margin": 0, "spacing": 0,
            }],
            "layers": [
                layer(1, "Main", self.main),
                layer(2, "Collisions", self.collision),
                {"id": 3, "name": "Objects", "type": "objectgroup", "visible": True, "opacity": 1,
                 "x": 0, "y": 0, "draworder": "topdown", "objects": self.objects},
            ],
        }


def _tiled_type(v: object) -> str:
    if isinstance(v, bool): return "bool"
    if isinstance(v, int): return "int"
    if isinstance(v, float): return "float"
    return "string"


def build_hub() -> Map:
    """Map 0 — Trường Học. Phẳng, an toàn, chỉ có NPC và lối ra."""
    m = Map("map0_truong_hoc", 56, 18)
    FLOOR = 12
    m.ground(0, 56, FLOOR)
    for x in (4, 13, 27, 41, 52):
        m.tree(x, FLOOR - 1, 4)
    for x in (7, 19, 33, 46):
        m.decor(x, FLOOR - 1, TUFT)
    m.decor(23, FLOOR - 1, BUSH)
    m.decor(37, FLOOR - 1, CRATE)
    # Sân tập: 2 bục gỗ thấp để người chơi thử nhảy trước khi ra trận.
    m.platform(16, 21, FLOOR - 3)
    m.platform(24, 28, FLOOR - 5)

    m.obj("player_spawn", "spawn", 3, FLOOR - 1)
    m.obj("npc_tieu_me", "npc", 11, FLOOR - 1, characterId="tieu_me", sceneId="act0_nhap_mon")
    m.obj("npc_tinh_truc", "npc", 34, FLOOR - 1, characterId="tinh_truc", sceneId="act0_nhap_mon")
    m.obj("tutorial_jump", "tutorial", 15, FLOOR - 1, sceneId="act0_tutorial_barks", key="jump")
    m.obj("exit_to_map1", "exit", 53, FLOOR - 1, targetMap="map1_rung_tap_su")
    return m


def build_forest() -> Map:
    """Map 1 — Rừng Tập Sự. Toạ độ bám nhịp docs/03 §Map 1."""
    m = Map("map1_rung_tap_su", 190, 20)
    FLOOR = 14

    # --- 0:00 HOOK + 0:20 Đoạn 1: mặt phẳng, dạy combo ---
    m.ground(0, 58, FLOOR)
    for x in (3, 12, 24, 37, 50):
        m.tree(x, FLOOR - 1, 5)
    for x in (8, 19, 31, 44, 55):
        m.decor(x, FLOOR - 1, TUFT)

    # --- 0:50 CỘT ẤN 1 ---
    m.obj("seal_pillar_1", "seal_pillar", 56, FLOOR - 2, index=1, hits=3,
          sceneId="act1_mid_pillar_1")

    # --- 1:20 Đoạn 2: bục gỗ 3 tầng ---
    m.ground(58, 64, FLOOR)
    m.ground(68, 76, FLOOR)
    # Chuỗi bục leo. Tầm nhảy tối đa ~3.8 tile cao / 5 tile ngang (xem PLAYER trong
    # src/game/entities/Player.ts), nên mỗi bước KHÔNG được quá 3 tile cao / 4 tile ngang.
    m.platform(64, 69, FLOOR - 3)   # +3 cao từ nền
    m.platform(72, 78, FLOOR - 5)   # +2 cao, 3 ngang từ bục trước
    m.platform(80, 86, FLOOR - 3)
    m.ground(80, 108, FLOOR)
    for x in (62, 84, 99):
        m.tree(x, FLOOR - 1, 5)

    # --- 1:50 nhánh phụ: rương ẩn trên cao, sau thác lá ---
    # Bục trung gian: không có nó thì rương cao 7 tile là bất khả thi, không phải "ẩn".
    m.platform(90, 96, FLOOR - 5)   # +2 cao, 4 ngang từ bục 80-86
    m.platform(100, 105, FLOOR - 7) # +2 cao, 4 ngang từ bục 90-96
    m.decor(102, FLOOR - 8, CRATE)
    m.obj("hidden_chest", "chest", 102, FLOOR - 8, item="da_nang_cap", qty=1, hidden=True)

    # --- 2:10 CỘT ẤN 2 (có Diệm Huỳnh bay quấy) ---
    m.ground(108, 132, FLOOR)
    m.obj("seal_pillar_2", "seal_pillar", 122, FLOOR - 2, index=2, hits=3,
          sceneId="act1_boss_lang_am")

    # --- 2:30 CAO TRÀO: đấu trường Lang Ám, phẳng và rộng để đọc telegraph ---
    m.ground(132, 170, FLOOR)
    for x in (134, 168):
        m.tree(x, FLOOR - 1, 6)
    m.obj("boss_arena", "arena", 136, FLOOR - 1, width_tiles=32, bossId="lang_am")
    m.obj("boss_spawn", "enemy", 160, FLOOR - 1, monsterId="lang_am", isBoss=True)

    # --- 3:20 GIẢI CỨU: lồng giam Hỏa Lang ---
    m.ground(170, 190, FLOOR)
    m.obj("cage_hoa_lang", "cage", 180, FLOOR - 1, characterId="hoa_lang",
          sceneId="act1_rescue")

    # Quái thường — vị trí bám nhịp: 3 Cuồng Thử ở Đoạn 1, Trúc Linh chắn Đoạn 2.
    for i, x in enumerate((22, 34, 47)):
        m.obj(f"cuong_thu_{i + 1}", "enemy", x, FLOOR - 1, monsterId="cuong_thu")
    for i, x in enumerate((70, 90)):
        m.obj(f"truc_linh_{i + 1}", "enemy", x, FLOOR - 1, monsterId="truc_linh")
    m.obj("diem_huynh_1", "enemy", 118, FLOOR - 5, monsterId="diem_huynh")
    for i, x in enumerate((112, 127)):
        m.obj(f"cuong_thu_late_{i + 1}", "enemy", x, FLOOR - 1, monsterId="cuong_thu")

    m.obj("player_spawn", "spawn", 2, FLOOR - 1)
    m.obj("intro_scene", "cutscene", 6, FLOOR - 1, sceneId="act1_rung_tap_su", trigger="onEnter")
    return m


def main() -> int:
    out_dir = sys.argv[1] if len(sys.argv) > 1 else "public/assets/maps"
    os.makedirs(out_dir, exist_ok=True)
    for m in (build_hub(), build_forest()):
        path = os.path.join(out_dir, f"{m.name}.json")
        with open(path, "w", encoding="utf-8") as fh:
            json.dump(m.to_tiled(), fh, ensure_ascii=False, separators=(",", ":"))
        solid = sum(1 for g in m.collision if g - 1 in SOLID)
        oneway = sum(1 for g in m.collision if g - 1 in ONEWAY)
        print(f"{path}: {m.w}x{m.h} tiles | {solid} ô đặc, {oneway} ô bục gỗ, {len(m.objects)} object")
    print("\nGID đặc:", sorted(i + 1 for i in SOLID))
    print("GID bục gỗ một chiều:", sorted(i + 1 for i in ONEWAY))
    return 0


if __name__ == "__main__":
    sys.exit(main())
