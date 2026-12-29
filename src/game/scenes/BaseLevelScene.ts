import Phaser from 'phaser';
import { getScene, loadContent, portraitTintOf, type GameContent } from '../../data/load';
import { buildSkillTree, syncTier1Nodes, type SkillTree } from '../../rules/skills';
import type { BondEventId } from '../../rules/bond';
import { applyTriggerEvents, type TriggerEffect } from '../../rules/events';
import {
  applyPartyBondEvent,
  createNewGame,
  nextRunAttempt,
  type GameState,
  type MapId,
} from '../../rules/progression';
import { SAVE_KEY, loadGame, saveGame, type SaveStorage } from '../../rules/save';
import { MUSIC, SFX, type MusicKey } from '../audioAssets';
import { CAMERA, FALL_DAMAGE, PLAYER } from '../constants';
import { GameAudio } from '../GameAudio';
import { Juice } from '../Juice';
import { InputReader, NEUTRAL_COMBAT_INPUT, NEUTRAL_PLAYER_INPUT, type Controls } from '../input';
import { buildParallax, buildTilemap, type BuiltLevel } from '../level/buildTilemap';
import { parseLevelObjects, type LevelObjects } from '../level/objects';
import { Player } from '../entities/Player';
import { PlayerCombat } from '../entities/PlayerCombat';
import { DialogueBox } from '../ui/DialogueBox';
import { BOND_TIER_NAMES } from '../ui/objectiveText';
import { Hud } from '../ui/Hud';

/** Trần hàng đợi cảnh thoại — xem `pendingScenes`. */
const MAX_PENDING_SCENES = 4;

/** Phần chung của mọi màn: tilemap, người chơi, camera, thoại, HUD, lưu game. */
export abstract class BaseLevelScene extends Phaser.Scene {
  protected content!: GameContent;
  protected skillTree!: SkillTree;
  protected level!: BuiltLevel;
  protected objects!: LevelObjects;
  protected player!: Player;
  protected combat!: PlayerCombat;
  protected hud!: Hud;
  protected dialogue!: DialogueBox;
  protected juice!: Juice;
  protected audio!: GameAudio;
  protected state!: GameState;
  private saveWarned = false;
  /** Vật lý đang bị treo vì đang chiếu thoại. Giữ cờ để không phát sự kiện mỗi khung. */
  private physicsHeld = false;
  /**
   * Cảnh thoại xin chiếu trong lúc đã có thoại khác đang mở.
   *
   * Trước đây `playScene` lặng lẽ `return` trong trường hợp này, nên `after`
   * bị NUỐT MẤT — mà `after` của cảnh cứu người chính là chỗ gọi
   * `markRescued`. Cứu xong mà game không ghi nhận là kẹt tiến độ vĩnh viễn.
   */
  private pendingScenes: { readonly sceneId: string; readonly after: (() => void) | undefined }[] =
    [];

  private controlsReader!: InputReader;
  private safeX = 0;
  private safeY = 0;

  constructor(
    sceneKey: string,
    protected readonly mapId: MapId,
    private readonly musicKey: MusicKey = MUSIC.forest,
  ) {
    super(sceneKey);
  }

  create(): void {
    this.content = loadContent();
    // Nhích NGAY khi vào màn, trước khi lớp con dựng RNG: chết rồi vào lại
    // phải ra chuỗi ngẫu nhiên khác, không lặp y hệt lần trước.
    this.skillTree = buildSkillTree(this.content.skills.nodes, this.content.skills.shardItem);
    // Bù node bậc 1 cho nhánh đã mở. Idempotent, nên vừa phục vụ bản lưu cũ
    // (mở nhánh từ trước khi có cây kỹ năng) vừa khỏi phải nối vào hệ sự kiện.
    this.state = syncTier1Nodes(this.skillTree, nextRunAttempt(this.restoreState()));
    this.juice = new Juice(this);
    this.juice.reset();
    this.audio = new GameAudio(this);
    this.audio.playMusic(this.musicKey);

    this.level = buildTilemap(this, this.mapId);
    buildParallax(this, this.level.widthPx, this.level.heightPx);
    // `cache.tilemap.get` khai kiểu `any`; ép về unknown rồi để Zod kiểm tra hình,
    // thay vì để `any` lan vào phần còn lại của scene.
    const cached: unknown = this.cache.tilemap.get(this.mapId);
    const rawMap =
      cached !== null && typeof cached === 'object' && 'data' in cached ? cached.data : undefined;
    this.objects = parseLevelObjects(rawMap, this.mapId);

    // Bốn cờ cuối: chặn trái, phải, trên — MỞ đáy.
    //
    // Đáy phải mở thì rơi xuống vực mới là rơi thật. Trước đây đáy cũng chặn,
    // nên người chơi rơi xuống hố chỉ đứng im trên một cái sàn vô hình ở đúng
    // mép dưới bản đồ: không mất máu, không hồi sinh, và `checkFellOutOfWorld`
    // thành mã chết vì `y` không bao giờ vượt nổi `heightPx`.
    this.physics.world.setBounds(
      0, 0, this.level.widthPx, this.level.heightPx,
      true, true, true, false,
    );
    this.spawnPlayer();
    this.setupCamera();

    this.hud = new Hud(this);
    this.hud.setHp(this.player.hp);
    this.hud.setObjective(this.state.currentObjective);
    this.dialogue = new DialogueBox(
      this,
      (speaker) => portraitTintOf(this.content, speaker),
      (speaker) => this.content.characters.characters[speaker]?.displayName ?? speaker,
    );
    this.controlsReader = new InputReader(this);

    this.wireAudio();
    this.buildLevel();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.juice.reset(); });
  }

  /**
   * Nối tiếng động vào các sự kiện đã có sẵn, thay vì nhét GameAudio vào
   * Player và PlayerCombat — chúng không cần biết game có tiếng hay không.
   */
  private wireAudio(): void {
    this.events.on('player-jumped', () => { this.audio.play(SFX.jump); });
    this.events.on('shuriken-thrown', () => { this.audio.play(SFX.shuriken); });
    this.events.on('combo-swing', (index: number) => {
      // Nhát thứ ba là nhát kết liễu — tiếng nặng hơn để tai nghe ra nhịp combo.
      this.audio.play(index >= 3 ? SFX.attackHeavy : SFX.attack);
    });

    const keyboard = this.input.keyboard;
    if (keyboard !== null) {
      keyboard.on('keydown-M', () => {
        this.hud.toast(this.audio.toggleMute() ? 'Đã tắt tiếng' : 'Đã bật tiếng', 1_200);
      });
    }
  }

  /** Lớp con dựng quái, cột ấn, NPC… ở đây. */
  protected abstract buildLevel(): void;

  /** Lớp con cập nhật quái, va chạm riêng của màn ở đây. */
  protected abstract tickLevel(controls: Controls, now: number): void;

  private spawnPlayer(): void {
    const { x, y } = this.objects.spawn;
    this.player = new Player(this, x, y);
    this.safeX = x;
    this.safeY = y;
    this.physics.add.collider(this.player, this.level.collisions, undefined, () =>
      // Giữ Xuống + Nhảy -> bỏ qua va chạm để tụt xuyên bục gỗ.
      !this.player.isDroppingThrough,
    );
    this.combat = new PlayerCombat(this, this.player);
    this.player.once('player-died', () => { this.onPlayerDied(); });
  }

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.level.widthPx, this.level.heightPx);
    cam.startFollow(this.player, true, CAMERA.lerp, CAMERA.lerp);
    cam.setDeadzone(CAMERA.deadzoneWidth, CAMERA.deadzoneHeight);
  }

  override update(_time: number, _delta: number): void {
    const now = this.time.now;
    const controls = this.controlsReader.read();

    if (this.dialogue.isOpen) {
      // Treo vật lý: không treo thì quái vẫn giữ nguyên vận tốc cũ mà lao tới,
      // và collider người-quái vẫn nổ, nên người chơi bị gặm máu trong lúc bị
      // khoá để đọc thoại và không thể phản kháng.
      this.holdPhysics(true);
      this.updateDuringDialogue(controls);
      return;
    }
    this.holdPhysics(false);

    // Đỡ đọc TRƯỚC khi player.tick: tryParry mở cửa sổ ngay frame này, nếu đọc
    // sau thì frame đầu tiên của cửa sổ đã trôi mất.
    if (controls.parry) this.tryParry();
    this.player.tick(controls.player);
    this.tickSeal(controls);
    this.combat.tick(controls.combat);
    this.hud.setHp(this.player.hp);
    this.hud.setCharge(this.combat.sealCharge);
    this.checkFellOutOfWorld();
    this.rememberSafeGround();
    this.tickLevel(controls, now);
  }

  private updateDuringDialogue(controls: Controls): void {
    this.player.tick(NEUTRAL_PLAYER_INPUT);
    this.combat.tick(NEUTRAL_COMBAT_INPUT);
    if (controls.choice !== null) {
      this.dialogue.pick(controls.choice);
      return;
    }
    if (controls.dialogueSkip) {
      this.dialogue.skip();
      return;
    }
    if (controls.dialogueNext) this.dialogue.next();
  }

  private tickSeal(controls: Controls): void {
    if (controls.combat.sealHeld) {
      this.combat.holdSeal();
      return;
    }
    if (!controls.sealJustReleased) return;
    const release = this.combat.releaseSeal();
    if (release === null) return;
    if (release.selfStunned) {
      this.hud.toast('Giữ quá lâu — tự choáng!');
      this.juice.shake('medium');
      return;
    }
    this.onSealRelease(release.damage, release.stunMs);
  }

  /** Lớp con quyết định Nén Ấn trúng ai. */
  protected onSealRelease(_damage: number, _stunMs: number): void {}

  private tryParry(): void {
    if (!this.player.tryParry()) return;
    // Âm thanh/hình ảnh của chính cú giơ đỡ nằm trong Player; ở đây chỉ rung nhẹ
    // để người chơi cảm được là nút đã ăn, kể cả khi không có đòn nào bay tới.
    this.juice.shake('light');
  }

  /**
   * Thưởng Bond cho CẢ ĐỘI. Hạn ngạch nằm trong `state.bondLedger` nên gọi lặp
   * cũng không farm được — docs/02 §5.2.
   */
  protected awardBond(event: BondEventId): void {
    const before = this.state;
    const result = applyPartyBondEvent(before, event);
    this.state = result.state;
    if (result.pointsApplied === 0) return;

    const sign = result.pointsApplied > 0 ? '+' : '';
    this.hud.toast(`Gắn bó ${sign}${result.pointsApplied}`, 1_600);
    for (const up of result.tierUps) {
      this.hud.toast(`${up.monsterId} đạt mốc ${BOND_TIER_NAMES[up.tier]}!`, 2_600);
    }
  }

  /** Rơi khỏi map: mất máu rồi hồi sinh, KHÔNG chết ngay — docs/02 §1. */
  private checkFellOutOfWorld(): void {
    if (this.player.y <= this.level.heightPx + 24) return;
    this.player.takeDamage(FALL_DAMAGE, this.player.x);
    if (!this.player.isDead) this.player.respawnAt(this.safeX, this.safeY);
  }

  private rememberSafeGround(): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (!body.blocked.down) return;
    this.safeX = this.player.x;
    this.safeY = this.player.y - 2;
  }

  private holdPhysics(hold: boolean): void {
    if (hold === this.physicsHeld) return;
    this.physicsHeld = hold;
    if (hold) this.physics.world.pause();
    else this.physics.world.resume();
  }

  protected playScene(sceneId: string, after?: () => void): void {
    if (this.dialogue.isOpen) {
      // Chặn trên số lượng: thoại tự gọi thoại thành vòng lặp thì hàng đợi
      // phình vô hạn. 4 là quá đủ cho mọi nhịp màn đã thiết kế.
      if (this.pendingScenes.length >= MAX_PENDING_SCENES) {
        console.warn(`[thoại] hàng đợi đầy, bỏ cảnh "${sceneId}"`);
        return;
      }
      this.pendingScenes.push({ sceneId, after });
      return;
    }
    this.dialogue.play(getScene(this.content, sceneId), (emitted) => {
      this.applyEvents(emitted);
      after?.();
      this.playNextPending();
    });
  }

  private playNextPending(): void {
    const next = this.pendingScenes.shift();
    if (next === undefined) return;
    this.playScene(next.sceneId, next.after);
  }

  protected applyEvents(raws: readonly string[]): void {
    const result = applyTriggerEvents(this.state, raws);
    // Cấp node bậc 1 NGAY khi nhánh vừa mở. Không có dòng này thì người chơi
    // cứu tiền bối xong phải đổi map mới có kỹ năng — trái với docs/02 §3
    // "mở ngay khi cứu tiền bối", và đúng vào khoảnh khắc đáng thưởng nhất.
    this.state = syncTier1Nodes(this.skillTree, result.state);
    this.hud.setObjective(this.state.currentObjective);
    for (const effect of result.effects) this.onTriggerEffect(effect);
    for (const unknown of result.unknown) {
      console.warn(`[thoại] sự kiện không xử lý được: ${unknown}`);
    }
    this.persist();
  }

  /** Lớp con phản ứng với tín hiệu render (spawn_wave, boss_start, cage_break…). */
  protected onTriggerEffect(_effect: TriggerEffect): void {}

  private onPlayerDied(): void {
    // Đồng hành chứng kiến chủ nhân gục: Bond tụt. Luật phanh `bondFloor` giữ
    // cho nó không tụt dưới mốc đã đạt, nên chết nhiều KHÔNG mất mốc đã lên.
    this.awardBond('knocked_out');
    this.persist();
    this.hud.toast('Gục ngã… thử lại nào', 2_400);
    this.time.delayedCall(1_600, () => this.scene.restart());
  }

  private storage(): SaveStorage | null {
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  }

  /**
   * Ghi tiến độ. Hỏng thì PHẢI báo cho người chơi biết: im lặng nuốt lỗi nghĩa là
   * họ chơi tiếp cả buổi rồi mất sạch. Chỉ báo một lần để không spam mỗi lần lưu.
   */
  protected persist(): void {
    const s = this.storage();
    if (s === null) {
      this.warnSaveBroken('Trình duyệt chặn lưu — tiến độ sẽ KHÔNG được giữ.');
      return;
    }
    if (!saveGame(s, this.state, new Date().toISOString())) {
      this.warnSaveBroken('Lưu thất bại (hết dung lượng?) — tiến độ có thể mất.');
    }
  }

  private warnSaveBroken(message: string): void {
    if (this.saveWarned) return;
    this.saveWarned = true;
    this.hud.toast(message, 4_000);
    console.warn(`[save] ${message}`);
  }

  private restoreState(): GameState {
    const s = this.storage();
    if (s === null) return createNewGame(Date.now() | 0);
    const result = loadGame(s);
    if (result.status === 'ok') return result.state;
    if (result.status === 'corrupt') {
      // Giữ lại bản hỏng trước khi ghi đè — mất tiến độ thì ít ra còn thứ để cứu.
      try {
        const raw = s.getItem(SAVE_KEY);
        if (raw !== null) s.setItem(`${SAVE_KEY}:corrupt`, raw);
      } catch {
        /* không sao lưu được thì thôi, không làm hỏng việc khởi động */
      }
      console.warn(`[save] bỏ qua bản lưu hỏng (đã giữ bản sao): ${result.detail}`);
    }
    return createNewGame(Date.now() | 0);
  }

  protected get maxPlayerHp(): number {
    return PLAYER.maxHp;
  }
}
