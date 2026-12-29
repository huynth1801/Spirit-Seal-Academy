import type Phaser from 'phaser';
import {
  advance,
  awaitingChoice,
  choose,
  indexNodes,
  isFinished,
  nodeAt,
  skipScene,
  startScene,
  type DialogueNode,
  type DialogueProgress,
  type DialogueScene,
} from '../../rules/dialogue';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../config';
import { pixelStyle } from './pixelText';

const BOX_HEIGHT = 58;
const MARGIN = 6;

/**
 * Hộp thoại. Luật đi trong đồ thị nằm ở `src/rules/dialogue.ts` (có test);
 * ở đây chỉ vẽ và nhận phím. Nút Bỏ qua là BẮT BUỘC — docs/04 §R13.
 */
export class DialogueBox {
  private readonly container: Phaser.GameObjects.Container;
  private readonly speakerText: Phaser.GameObjects.Text;
  private readonly lineText: Phaser.GameObjects.Text;
  private readonly hintText: Phaser.GameObjects.Text;
  private readonly portrait: Phaser.GameObjects.Rectangle;
  private readonly choiceTexts: Phaser.GameObjects.Text[] = [];

  private scene_: DialogueScene | null = null;
  private progress: DialogueProgress | null = null;
  private index: ReadonlyMap<string, DialogueNode> | null = null;
  private onDone: ((emitted: readonly string[]) => void) | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly tintOf: (speaker: string) => number | null,
    private readonly displayNameOf: (speaker: string) => string,
  ) {
    const top = LOGICAL_HEIGHT - BOX_HEIGHT - MARGIN;
    const bg = scene.add
      .rectangle(0, 0, LOGICAL_WIDTH - MARGIN * 2, BOX_HEIGHT, 0x14_16_1f, 0.94)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0x4a_50_68);

    this.portrait = scene.add.rectangle(6, 6, 20, 20, 0xff_ff_ff).setOrigin(0, 0);
    this.speakerText = scene.add.text(31, 6, '', pixelStyle({ color: '#FFD98C' }));
    this.lineText = scene.add.text(31, 18, '', pixelStyle({
      color: '#F2F0E8',
      wordWrap: { width: LOGICAL_WIDTH - MARGIN * 2 - 40 },
      lineSpacing: 2,
    }));
    this.hintText = scene.add
      // 8px chứ không phải 7px: cỡ lẻ làm font bị khử răng cưa (xem pixelText.ts).
      .text(LOGICAL_WIDTH - MARGIN * 2 - 6, BOX_HEIGHT - 11, '[Space] tiếp · [Esc] bỏ qua',
        pixelStyle({ color: '#8A90A6' }))
      .setOrigin(1, 0);

    this.container = scene.add
      .container(MARGIN, top, [bg, this.portrait, this.speakerText, this.lineText, this.hintText])
      .setDepth(2_000)
      .setScrollFactor(0)
      .setVisible(false);
  }

  get isOpen(): boolean {
    return this.progress !== null;
  }

  /** Đang chờ người chơi chọn — scene phải khoá điều khiển nhân vật. */
  get isChoosing(): boolean {
    return this.choiceTexts.length > 0;
  }

  play(scene: DialogueScene, onDone: (emitted: readonly string[]) => void): void {
    this.scene_ = scene;
    this.index = indexNodes(scene);
    this.progress = startScene(scene);
    this.onDone = onDone;
    this.container.setVisible(true);
    this.render();
  }

  /** [Space] / [Enter]: sang node kế, hoặc xác nhận lựa chọn đang trỏ tới. */
  next(): void {
    const { scene_, progress, index } = this;
    if (scene_ === null || progress === null || index === null) return;
    if (this.isChoosing) return;
    this.progress = advance(scene_, progress, index);
    this.render();
  }

  pick(choiceIndex: number): void {
    const { scene_, progress, index } = this;
    if (scene_ === null || progress === null || index === null || !this.isChoosing) return;
    this.progress = choose(scene_, progress, choiceIndex, index);
    this.render();
  }

  /** [Esc]: bỏ qua cả cảnh nhưng VẪN gom đủ triggerEvent — Skip không nuốt phần thưởng. */
  skip(): void {
    const { scene_, progress } = this;
    if (scene_ === null || progress === null) return;
    if (!scene_.skippable) return;
    this.progress = skipScene(scene_, progress);
    this.render();
  }

  private render(): void {
    const { scene_, progress, index } = this;
    if (scene_ === null || progress === null || index === null) return;

    if (isFinished(progress)) {
      this.finish(progress.emitted);
      return;
    }

    const node = nodeAt(scene_, progress, index);
    if (node === null) {
      this.finish(progress.emitted);
      return;
    }

    this.speakerText.setText(this.displayNameOf(node.speaker));
    this.lineText.setText(node.line);
    const tint = this.tintOf(node.speaker);
    this.portrait.setFillStyle(tint ?? 0x6e_6a_8a);

    this.clearChoices();
    if (awaitingChoice(node)) this.renderChoices(node);
    this.hintText.setText(
      this.isChoosing
        ? '[1..3] chọn'
        : scene_.skippable
          ? '[Space] tiếp · [Esc] bỏ qua'
          : '[Space] tiếp',
    );
  }

  private renderChoices(node: DialogueNode): void {
    const choices = node.choices ?? [];
    this.lineText.setText(node.line);
    choices.forEach((c, i) => {
      const label = this.scene.add
        .text(31, 30 + i * 9, `${String(i + 1)}. ${c.label}`, pixelStyle({ color: '#9FE0C4' }))
        .setDepth(2_001);
      this.container.add(label);
      this.choiceTexts.push(label);
    });
  }

  private clearChoices(): void {
    for (const t of this.choiceTexts) t.destroy();
    this.choiceTexts.length = 0;
  }

  private finish(emitted: readonly string[]): void {
    const done = this.onDone;
    this.clearChoices();
    this.container.setVisible(false);
    this.scene_ = null;
    this.progress = null;
    this.index = null;
    this.onDone = null;
    done?.(emitted);
  }

  destroy(): void {
    this.clearChoices();
    this.container.destroy(true);
  }
}
