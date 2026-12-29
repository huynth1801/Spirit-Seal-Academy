import Phaser from 'phaser';
import type { PlayerInput } from './entities/Player';
import type { CombatInput } from './entities/PlayerCombat';

/** Phím điều khiển. Hỗ trợ cả mũi tên lẫn WASD — docs/02 §1. */
export interface Controls {
  readonly player: PlayerInput;
  readonly combat: CombatInput;
  readonly sealJustReleased: boolean;
  readonly dialogueNext: boolean;
  readonly dialogueSkip: boolean;
  readonly choice: number | null;
  readonly interact: boolean;
  readonly throwGem: boolean;
  /** Hỏa Phản — docs/02 §3.1 node H1. */
  readonly parry: boolean;
}

interface KeyMap {
  readonly left: Phaser.Input.Keyboard.Key[];
  readonly right: Phaser.Input.Keyboard.Key[];
  readonly down: Phaser.Input.Keyboard.Key[];
  readonly jump: Phaser.Input.Keyboard.Key[];
  readonly attack: Phaser.Input.Keyboard.Key;
  readonly shuriken: Phaser.Input.Keyboard.Key;
  readonly seal: Phaser.Input.Keyboard.Key;
  readonly gem: Phaser.Input.Keyboard.Key;
  readonly parry: Phaser.Input.Keyboard.Key;
  readonly interact: Phaser.Input.Keyboard.Key;
  readonly skip: Phaser.Input.Keyboard.Key;
  readonly choices: Phaser.Input.Keyboard.Key[];
}

const anyDown = (keys: readonly Phaser.Input.Keyboard.Key[]): boolean => keys.some((k) => k.isDown);

/**
 * `JustDown` TIÊU THỤ cờ vừa-bấm: gọi lần hai trong cùng frame luôn trả false.
 * Nên mỗi phím chỉ được đọc ĐÚNG MỘT LẦN mỗi frame, rồi mới suy ra các cờ dùng chung.
 * (Bug thật đã gặp: Space vừa là Nhảy vừa là "tiếp thoại" — đọc hai lần khiến hộp
 * thoại không bao giờ sang được node kế.)
 */
function consumeJustDown(keys: readonly Phaser.Input.Keyboard.Key[]): boolean {
  let hit = false;
  for (const k of keys) {
    if (Phaser.Input.Keyboard.JustDown(k)) hit = true;
  }
  return hit;
}

export class InputReader {
  private readonly keys: KeyMap;

  constructor(scene: Phaser.Scene) {
    const kb = scene.input.keyboard;
    if (kb === null) throw new Error('InputReader: scene không có bàn phím');
    const k = (code: string): Phaser.Input.Keyboard.Key => kb.addKey(code, true, true);

    this.keys = {
      left: [k('LEFT'), k('A')],
      right: [k('RIGHT'), k('D')],
      down: [k('DOWN'), k('S')],
      jump: [k('SPACE'), k('W'), k('UP')],
      attack: k('J'),
      shuriken: k('K'),
      seal: k('L'),
      gem: k('I'),
      // docs/02 §1 không xếp phím cho "đỡ". Chọn H: sát J (đánh) nên đỡ được
      // bằng phản xạ, và không đụng Shift đang để dành cho Lướt ở Màn 2.
      parry: k('H'),
      interact: k('E'),
      skip: k('ESC'),
      choices: [k('ONE'), k('TWO'), k('THREE')],
    };
  }

  read(): Controls {
    const k = this.keys;
    const sealHeld = k.seal.isDown;

    // Đọc một lần, dùng nhiều nơi.
    const jumpJust = consumeJustDown(k.jump);
    const interactJust = consumeJustDown([k.interact]);
    const skipJust = consumeJustDown([k.skip]);
    const attackJust = consumeJustDown([k.attack]);
    const shurikenJust = consumeJustDown([k.shuriken]);
    const gemJust = consumeJustDown([k.gem]);
    const parryJust = consumeJustDown([k.parry]);
    const choiceIdx = k.choices.findIndex((key) => Phaser.Input.Keyboard.JustDown(key));

    return {
      player: {
        left: anyDown(k.left),
        right: anyDown(k.right),
        down: anyDown(k.down),
        jumpJustPressed: jumpJust,
        jumpHeld: anyDown(k.jump),
      },
      combat: {
        attackPressed: attackJust,
        shurikenPressed: shurikenJust,
        sealHeld,
      },
      sealJustReleased: Phaser.Input.Keyboard.JustUp(k.seal),
      // Space vừa là nhảy vừa là "tiếp" — lúc đang thoại thì scene khoá nhân vật lại.
      dialogueNext: jumpJust || interactJust,
      dialogueSkip: skipJust,
      choice: choiceIdx >= 0 ? choiceIdx : null,
      interact: interactJust,
      throwGem: gemJust,
      parry: parryJust,
    };
  }
}

/** Không bấm gì — dùng khi đang chiếu thoại để nhân vật đứng yên. */
export const NEUTRAL_PLAYER_INPUT: PlayerInput = {
  left: false,
  right: false,
  down: false,
  jumpJustPressed: false,
  jumpHeld: false,
};

export const NEUTRAL_COMBAT_INPUT: CombatInput = {
  attackPressed: false,
  shurikenPressed: false,
  sealHeld: false,
};
