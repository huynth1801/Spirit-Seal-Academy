import Phaser from 'phaser';
import { attemptCapture, type CaptureInput } from '../../rules/capture';
import { createRng, type Rng } from '../../rules/rng';
import {
  addItem,
  itemCount,
  markBossCleared,
  markRescued,
  recruitCompanion,
} from '../../rules/progression';
import type { TriggerEffect } from '../../rules/events';
import { CHARGE_SEAL, COMBO } from '../constants';
import type { Controls } from '../input';
import { Enemy } from '../entities/Enemy';
import { ChargerEnemy, FlyerEnemy, GuardEnemy } from '../entities/enemyTypes';
import { createBoss, createEnemy, isKnownMonster } from '../entities/enemyFactory';
import { LangAmBoss } from '../entities/LangAm';
import { Cage, SealPillar } from '../entities/interactables';
import { boolProp, numberProp, optionalString, requireString, type LevelObject } from '../level/objects';
import { BaseLevelScene } from './BaseLevelScene';

const INTERACT_RANGE = 24;

/** Map 1 — Rừng Tập Sự. Nhịp màn bám docs/03 §Map 1. */
export class ForestScene extends BaseLevelScene {
  private enemies!: Phaser.Physics.Arcade.Group;
  private pillars: SealPillar[] = [];
  private cage: Cage | null = null;
  private boss: LangAmBoss | null = null;
  private bossSpawn: LevelObject | null = null;
  private chest: LevelObject | null = null;
  private chestSprite: Phaser.GameObjects.Rectangle | null = null;
  private rng!: Rng;
  private pillarsBroken = 0;
  private introPlayed = false;
  /** Nhát hiện tại đã ăn vào những ai — hitbox bật 140-200ms nên không có sổ này
   *  thì một nhát trúng 8-12 lần (đã đo thật trong trình duyệt). */
  private hitThisSwing = new Set<Enemy>();
  private hitSwingId = -1;

  constructor() {
    super('Forest', 'map1_rung_tap_su');
  }

  protected buildLevel(): void {
    this.resetLevelState();
    this.rng = createRng(this.state.runSeed).fork('map1');
    this.enemies = this.physics.add.group({ runChildUpdate: false });

    for (const o of this.objects.byKind('enemy')) {
      if (boolProp(o, 'isBoss')) {
        this.bossSpawn = o;
        continue;
      }
      this.spawnEnemy(o);
    }
    for (const o of this.objects.byKind('seal_pillar')) this.spawnPillar(o);
    this.spawnCage();
    this.spawnChest();
    this.wireCollisions();

    this.hud.setObjective(this.state.currentObjective ?? 'Phá 2 Cột Phong Ấn');
  }

  /**
   * `scene.restart()` DÙNG LẠI chính object scene: field khởi tạo ở chỗ khai báo
   * KHÔNG chạy lại. Không dọn tay thì sau mỗi lần gục, danh sách cột ấn / quái lại
   * dài thêm (lỗi thật đã gặp: 2 cột ấn thành 4 sau một lần chết).
   */
  private resetLevelState(): void {
    this.pillars = [];
    this.cage = null;
    this.boss = null;
    this.bossSpawn = null;
    this.chest = null;
    this.chestSprite = null;
    this.pillarsBroken = 0;
    this.introPlayed = false;
    this.hitThisSwing = new Set<Enemy>();
    this.hitSwingId = -1;
  }

  /**
   * Nhóm `enemies` chỉ chứa Enemy, nhưng kiểu của Phaser trả về GameObject.
   * Kiểm tra thật lúc chạy thay vì ép kiểu mù: nếu một ngày có thứ khác lọt vào
   * nhóm, ta bỏ qua nó chứ không gọi nhầm phương thức rồi nổ giữa trận.
   */
  private *liveEnemies(): Generator<Enemy> {
    for (const child of this.enemies.getChildren()) {
      if (child instanceof Enemy && child.active) yield child;
    }
  }

  /** Ép kiểu có kiểm tra cho callback va chạm của Arcade. */
  private static asEnemy(obj: unknown): Enemy | null {
    return obj instanceof Enemy ? obj : null;
  }

  // ---------- dựng màn ----------

  private spawnEnemy(o: LevelObject): Enemy | null {
    const id = requireString(o, 'monsterId');
    if (!isKnownMonster(id)) {
      console.warn(`[map1] chưa có sprite cho quái "${id}" — bỏ qua`);
      return null;
    }
    const enemy = createEnemy(this, id, o.x, o.y, this.content);
    this.enemies.add(enemy);
    enemy.once('enemy-died', (e: Enemy) => {
      this.onEnemyDied(e);
    });
    return enemy;
  }

  private spawnPillar(o: LevelObject): void {
    const pillar = new SealPillar(this, o.x, o.y, {
      index: numberProp(o, 'index', this.pillars.length + 1),
      hits: numberProp(o, 'hits', 3),
      sceneId: optionalString(o, 'sceneId'),
    });
    pillar.once('pillar-broken', (p: SealPillar) => { this.onPillarBroken(p); });
    this.pillars.push(pillar);
  }

  private spawnCage(): void {
    const o = this.objects.byKind('cage')[0];
    if (o === undefined) return;
    this.cage = new Cage(this, o.x, o.y, {
      characterId: requireString(o, 'characterId'),
      sceneId: optionalString(o, 'sceneId'),
    });
  }

  private spawnChest(): void {
    const o = this.objects.byKind('chest')[0];
    if (o === undefined) return;
    this.chest = o;
    this.chestSprite = this.add.rectangle(o.x, o.y - 5, 8, 8, 0xff_a0_3c).setDepth(34);
  }

  private wireCollisions(): void {
    this.physics.add.collider(this.enemies, this.level.collisions);
    this.physics.add.overlap(this.combat.hitbox, this.enemies, (_hb, target) => {
      const enemy = ForestScene.asEnemy(target);
      if (enemy !== null) this.hitEnemy(enemy);
    });
    this.physics.add.overlap(this.combat.shurikens, this.enemies, (star, target) => {
      const sprite = star as Phaser.Physics.Arcade.Sprite;
      const enemy = ForestScene.asEnemy(target);
      this.combat.recycle(sprite);
      if (enemy !== null) this.damageEnemy(enemy, 6, sprite.x, 'light');
    });
    this.physics.add.collider(this.combat.shurikens, this.level.collisions, (star) => {
      this.combat.recycle(star as Phaser.Physics.Arcade.Sprite);
    });
    this.physics.add.overlap(this.player, this.enemies, (_p, target) => {
      const enemy = ForestScene.asEnemy(target);
      if (enemy !== null) this.touchEnemy(enemy);
    });
    for (const pillar of this.pillars) {
      this.physics.add.overlap(this.combat.hitbox, pillar, () => { this.hitPillar(pillar); });
    }
  }

  // ---------- vòng lặp ----------

  protected tickLevel(controls: Controls, now: number): void {
    this.tickIntro();
    for (const enemy of this.liveEnemies()) {
      enemy.tick(this.player.x, this.player.y, now);
    }
    this.tickBoss();
    if (controls.throwGem) this.throwGem();
    this.tickChest(controls);
  }

  private tickBoss(): void {
    const boss = this.boss;
    if (boss === null || !boss.active) {
      this.hud.setBoss(null);
      return;
    }
    this.hud.setBoss(boss.monster.name, boss.hp / boss.monster.maxHp, boss.isOpen);
    // Choáng làm đóng băng nhịp đánh, nên nhát đang treo cũng phải treo theo.
    if (boss.isStunned || !boss.hasLiveSwipe) return;
    if (Math.abs(boss.x - this.player.x) > boss.swipeReach) return;
    boss.consumeSwipe();
    if (this.player.takeDamage(boss.swipeDamage, boss.x)) this.juice.impact('medium');
  }

  private tickChest(controls: Controls): void {
    const chest = this.chest;
    if (chest === null || this.chestSprite === null) return;
    const near =
      Math.abs(this.player.x - chest.x) <= INTERACT_RANGE &&
      Math.abs(this.player.y - chest.y) <= INTERACT_RANGE;
    if (!near || !controls.interact) return;

    const item = requireString(chest, 'item');
    this.state = addItem(this.state, item, numberProp(chest, 'qty', 1));
    this.hud.toast(`Tìm thấy: ${item}`);
    this.chestSprite.destroy();
    this.chestSprite = null;
    this.chest = null;
    this.persist();
  }

  // ---------- đánh nhau ----------

  private hitEnemy(enemy: Enemy): void {
    if (!enemy.active || this.combat.comboIndex === 0) return;

    // Mỗi nhát chỉ ăn MỘT lần trên mỗi mục tiêu.
    const swing = this.combat.swingId;
    if (swing !== this.hitSwingId) {
      this.hitSwingId = swing;
      this.hitThisSwing.clear();
    }
    if (this.hitThisSwing.has(enemy)) return;
    this.hitThisSwing.add(enemy);

    const finisher = this.combat.isFinisherSwing;
    this.damageEnemy(enemy, this.combat.currentDamage, this.player.x, finisher ? 'heavy' : 'light');
    if (finisher) enemy.knockback(this.player.x, COMBO.finisherKnockbackPx);
  }

  private damageEnemy(
    enemy: Enemy,
    amount: number,
    fromX: number,
    weight: 'light' | 'medium' | 'heavy',
  ): void {
    const dealt = enemy.takeDamage(amount, fromX);
    if (dealt === 0) return;
    this.juice.impact(weight);
    this.juice.flash(enemy);
    this.juice.damageNumber(enemy.x, enemy.y - 10, dealt, weight === 'heavy');
  }

  private touchEnemy(enemy: Enemy): void {
    if (!enemy.active || this.player.isInvulnerable) return;
    const damage =
      enemy instanceof ChargerEnemy || enemy instanceof GuardEnemy || enemy instanceof FlyerEnemy
        ? enemy.contactDamage
        : 6;
    if (this.player.takeDamage(damage, enemy.x)) this.juice.impact('light');
  }

  protected override onSealRelease(damage: number, stunMs: number): void {
    this.juice.impact('heavy');
    for (const enemy of this.liveEnemies()) {
      if (Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y) > CHARGE_SEAL.radius) {
        continue;
      }
      this.damageEnemy(enemy, damage, this.player.x, 'heavy');
      if (stunMs > 0) enemy.stun(stunMs);
    }
  }

  private hitPillar(pillar: SealPillar): void {
    if (this.combat.comboIndex === 0) return;
    if (!pillar.hit(this.time.now)) return;
    this.juice.impact('medium');
  }

  // ---------- bắt quái ----------

  private throwGem(): void {
    if (itemCount(this.state, 'ngoc_thuong') <= 0) {
      this.hud.toast('Hết Ngọc Thường');
      return;
    }
    const target = this.nearestCapturable();
    if (target === null) {
      this.hud.toast('Không có mục tiêu đủ yếu để bắt');
      return;
    }

    const input: CaptureInput = {
      rarity: target.monster.rarity,
      hp: target.hp,
      maxHp: target.monster.maxHp,
      status: target.status,
      gem: 'ngoc_thuong',
      gemElementMatches: true,
      finisherMatchedElement: false,
      hasPhongAnThu: false,
      isStoryBoss: target instanceof LangAmBoss,
    };

    const result = attemptCapture(input, this.rng);
    if (result.outcome === 'blocked') {
      // Đòn không ra -> KHÔNG mất ngọc. Trừ trước rồi mới kiểm tra là ăn cướp của người chơi.
      this.hud.toast(
        result.reason === 'story_boss' ? 'Không bắt được Boss cốt truyện' : 'Quái còn quá khoẻ',
      );
      return;
    }
    this.state = addItem(this.state, 'ngoc_thuong', -1);
    if (result.outcome === 'caught') {
      this.onCaptured(target);
      return;
    }
    target.enrage(result.enrageMs);
    this.hud.toast(`Hụt! (${String(Math.round(result.rateBp / 100))}%) — nó nổi giận`);
    this.juice.shake('medium');
  }

  private nearestCapturable(): Enemy | null {
    let best: Enemy | null = null;
    let bestDist = Number.POSITIVE_INFINITY;
    for (const enemy of this.liveEnemies()) {
      if (enemy.isDead) continue;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
      if (d > 72 || d >= bestDist) continue;
      best = enemy;
      bestDist = d;
    }
    return best;
  }

  private onCaptured(enemy: Enemy): void {
    const { state, sentToStable } = recruitCompanion(this.state, {
      instanceId: `${enemy.monster.id}-${Date.now().toString(36)}`,
      monsterId: enemy.monster.id,
      nickname: null,
      element: enemy.monster.element,
      level: 1,
      bond: 0,
      bondFloor: 0,
    });
    this.state = state;
    this.hud.toast(
      sentToStable
        ? `Bắt được ${enemy.monster.name}! Đội đã đủ — gửi vào Chuồng.`
        : `Bắt được ${enemy.monster.name}! Đã vào đội.`,
      2_400,
    );
    this.juice.impact('heavy');
    enemy.captured();
    this.persist();
  }

  // ---------- nhịp màn ----------

  private onEnemyDied(enemy: Enemy): void {
    this.juice.impact('light');
    for (const drop of enemy.monster.drops) {
      this.state = addItem(this.state, drop, 1);
    }
    if (enemy === this.boss) this.onBossDefeated();
    this.persist();
  }

  private onPillarBroken(pillar: SealPillar): void {
    this.pillarsBroken += 1;
    this.juice.impact('heavy');
    this.hud.toast(`Cột Phong Ấn ${String(pillar.pillarIndex)} vỡ!`);
    const sceneId = pillar.sceneIdOnBreak;
    if (sceneId !== null) this.playScene(sceneId);
    if (this.pillarsBroken >= this.pillars.length) this.spawnBoss();
  }

  private spawnBoss(): void {
    const o = this.bossSpawn;
    if (o === null || this.boss !== null) return;
    this.boss = createBoss(this, o.x, o.y, this.content);
    this.enemies.add(this.boss);
    this.boss.once('enemy-died', (e: Enemy) => {
      this.onEnemyDied(e); // boss cũng rơi nguyên liệu như mọi quái khác
    });
    this.hud.toast('Lang Ám xuất hiện!', 2_200);
  }

  private onBossDefeated(): void {
    this.boss = null;
    this.hud.setBoss(null);
    this.state = markBossCleared(this.state, 'map1_rung_tap_su');
    this.cage?.open();
    this.playScene('act1_rescue', () => {
      this.state = markRescued(this.state, 'map1_rung_tap_su');
      this.persist();
      this.hud.toast('Đã cứu Hỏa Lang! Màn 1 hoàn thành.', 3_000);
    });
  }

  protected override onTriggerEffect(effect: TriggerEffect): void {
    if (effect.verb === 'cage_break') this.cage?.open();
    if (effect.verb === 'enemy_enrage') {
      for (const enemy of this.liveEnemies()) enemy.enrage(3_000);
    }
    if (effect.verb === 'return_to_hub') this.scene.start('Hub');
  }

  /** Chiếu cảnh mở màn đúng một lần, khi người chơi đi tới mốc trigger. */
  private tickIntro(): void {
    if (this.introPlayed) return;
    const intro = this.objects.byKind('cutscene')[0];
    if (intro === undefined || this.player.x < intro.x) return;
    this.introPlayed = true;
    const sceneId = optionalString(intro, 'sceneId');
    if (sceneId !== null) this.playScene(sceneId);
  }
}
