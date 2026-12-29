import type Phaser from 'phaser';
import { MUSIC } from '../audioAssets';
import { optionalString, requireString, type LevelObject } from '../level/objects';
import { hasSeen } from '../../rules/progression';
import type { Controls } from '../input';
import { BaseLevelScene } from './BaseLevelScene';

const INTERACT_RANGE = 22;

/** Map 0 — Trường Học. Không có quái: chỗ này để làm quen phím và nghe Tiểu Mễ. */
export class HubScene extends BaseLevelScene {
  private markers: Array<{ readonly obj: LevelObject; readonly sprite: Phaser.GameObjects.Arc }> = [];
  private exitObj: LevelObject | null = null;

  constructor() {
    super('Hub', 'map0_truong_hoc', MUSIC.hub);
  }

  protected buildLevel(): void {
    // scene.restart() dùng lại object scene -> phải dọn tay (xem ForestScene.resetLevelState).
    this.markers = [];
    this.exitObj = null;

    for (const npc of [...this.objects.byKind('npc'), ...this.objects.byKind('tutorial')]) {
      const dot = this.add.circle(npc.x, npc.y - 10, 3, 0x9f_e0_c4).setDepth(30);
      this.tweens.add({ targets: dot, y: dot.y - 3, duration: 700, yoyo: true, repeat: -1 });
      this.markers.push({ obj: npc, sprite: dot });
    }
    this.exitObj = this.objects.byKind('exit')[0] ?? null;

    this.hud.setObjective(this.state.currentObjective ?? 'Nói chuyện với Tiểu Mễ  ·  [E]');
    // Lần đầu vào game thì tự chiếu cảnh nhập môn, lần sau thì thôi.
    if (!hasSeen(this.state, 'scene:act0_nhap_mon')) {
      this.time.delayedCall(400, () => {
        this.playScene('act0_nhap_mon', () => {
          this.applyEvents(['tutorial_shown:act0_nhap_mon']);
          this.state = { ...this.state, seen: [...this.state.seen, 'scene:act0_nhap_mon'] };
          this.persist();
        });
      });
    }
  }

  protected tickLevel(controls: Controls, _now: number): void {
    const near = this.nearestMarker();
    this.hud.setObjective(
      near !== null ? `[E] nói chuyện` : this.state.currentObjective ?? 'Ra cổng rừng  ·  →',
    );

    if (controls.interact && near !== null) {
      const sceneId = optionalString(near.obj, 'sceneId');
      if (sceneId !== null) this.playScene(sceneId);
      return;
    }

    if (this.exitObj !== null && Math.abs(this.player.x - this.exitObj.x) <= INTERACT_RANGE) {
      this.leaveToForest(this.exitObj);
    }
  }

  private nearestMarker(): { readonly obj: LevelObject } | null {
    for (const m of this.markers) {
      if (Math.abs(this.player.x - m.obj.x) <= INTERACT_RANGE) return m;
    }
    return null;
  }

  private leaveToForest(exit: LevelObject): void {
    const target = requireString(exit, 'targetMap');
    if (target !== 'map1_rung_tap_su') return;
    this.applyEvents([`unlock_map:${target}`]);
    this.scene.start('Forest');
  }
}
