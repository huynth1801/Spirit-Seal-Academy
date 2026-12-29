/**
 * Chạy đồ thị hội thoại từ `data/dialogue/*.json` — docs/04-hoi-thoai.md.
 * Hàm thuần, không đụng Phaser: lớp render chỉ việc vẽ node hiện tại và gọi `advance`.
 */

export interface DialogueChoice {
  readonly label: string;
  readonly nextId: string;
  readonly triggerEvent?: string | null | undefined;
}

export interface DialogueNode {
  readonly dialogueId: string;
  readonly speaker: string;
  readonly portraitTint?: string | null | undefined;
  readonly line: string;
  readonly nextId: string | null;
  readonly triggerEvent?: string | null | undefined;
  readonly choices?: readonly DialogueChoice[] | undefined;
  readonly sfx?: string | null | undefined;
  readonly note?: string | null | undefined;
}

export interface DialogueScene {
  readonly sceneId: string;
  readonly map: string;
  readonly act?: number | undefined;
  readonly trigger?: string | undefined;
  readonly skippable: boolean;
  readonly estimatedSeconds?: number | undefined;
  readonly nodes: readonly DialogueNode[];
}

/**
 * Trần số bước mỗi scene. Validator kiểm `nextId` tồn tại nhưng KHÔNG kiểm chu trình —
 * một vòng lặp trong dữ liệu sẽ treo game. Thà dừng và báo còn hơn đứng hình.
 */
export const MAX_STEPS = 256;

export interface DialogueProgress {
  readonly sceneId: string;
  /** null = scene đã kết thúc. */
  readonly nodeId: string | null;
  readonly steps: number;
  /** `triggerEvent` gom lại theo thứ tự phát ra, để `applyTriggerEvents` xử lý. */
  readonly emitted: readonly string[];
  readonly truncated: boolean;
}

export class DialogueError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'DialogueError';
  }
}

/** Index node theo id — O(1) thay vì `.find()` trong vòng lặp. */
export function indexNodes(scene: DialogueScene): ReadonlyMap<string, DialogueNode> {
  const map = new Map<string, DialogueNode>();
  for (const node of scene.nodes) {
    if (map.has(node.dialogueId)) {
      throw new DialogueError(`Scene "${scene.sceneId}": dialogueId trùng "${node.dialogueId}"`);
    }
    map.set(node.dialogueId, node);
  }
  return map;
}

export function startScene(scene: DialogueScene): DialogueProgress {
  const first = scene.nodes[0];
  if (first === undefined) {
    throw new DialogueError(`Scene "${scene.sceneId}": không có node nào`);
  }
  return {
    sceneId: scene.sceneId,
    nodeId: first.dialogueId,
    steps: 1,
    emitted: first.triggerEvent != null ? [first.triggerEvent] : [],
    truncated: false,
  };
}

export function nodeAt(
  scene: DialogueScene,
  progress: DialogueProgress,
  index?: ReadonlyMap<string, DialogueNode>,
): DialogueNode | null {
  if (progress.nodeId === null) return null;
  const node = (index ?? indexNodes(scene)).get(progress.nodeId);
  if (node === undefined) {
    throw new DialogueError(`Scene "${scene.sceneId}": nextId "${progress.nodeId}" không tồn tại`);
  }
  return node;
}

export const isFinished = (p: DialogueProgress): boolean => p.nodeId === null;

/** Node đang chờ người chơi chọn thì phải gọi `choose`, không phải `advance`. */
export function awaitingChoice(node: DialogueNode | null): boolean {
  return node !== null && node.choices !== undefined && node.choices.length > 0;
}

function step(
  scene: DialogueScene,
  progress: DialogueProgress,
  nextId: string | null,
  extraEvents: readonly string[],
  index: ReadonlyMap<string, DialogueNode>,
): DialogueProgress {
  const emitted = [...progress.emitted, ...extraEvents];

  if (nextId === null) {
    return { ...progress, nodeId: null, steps: progress.steps + 1, emitted };
  }
  if (progress.steps + 1 > MAX_STEPS) {
    return { ...progress, nodeId: null, steps: progress.steps + 1, emitted, truncated: true };
  }
  const next = index.get(nextId);
  if (next === undefined) {
    throw new DialogueError(`Scene "${scene.sceneId}": nextId "${nextId}" không tồn tại`);
  }
  return {
    ...progress,
    nodeId: nextId,
    steps: progress.steps + 1,
    emitted: next.triggerEvent != null ? [...emitted, next.triggerEvent] : emitted,
  };
}

/** Sang node kế tiếp. Node đang chờ lựa chọn thì ném lỗi — gọi `choose` thay vì. */
export function advance(
  scene: DialogueScene,
  progress: DialogueProgress,
  index: ReadonlyMap<string, DialogueNode> = indexNodes(scene),
): DialogueProgress {
  const node = nodeAt(scene, progress, index);
  if (node === null) return progress;
  if (awaitingChoice(node)) {
    throw new DialogueError(`Node "${node.dialogueId}" đang chờ lựa chọn — dùng choose() chứ không phải advance()`);
  }
  return step(scene, progress, node.nextId, [], index);
}

/** Chọn một nhánh. `choices` làm `nextId` của node bị bỏ qua (docs/04 §4). */
export function choose(
  scene: DialogueScene,
  progress: DialogueProgress,
  choiceIndex: number,
  index: ReadonlyMap<string, DialogueNode> = indexNodes(scene),
): DialogueProgress {
  const node = nodeAt(scene, progress, index);
  if (node === null) return progress;
  if (!awaitingChoice(node)) {
    throw new DialogueError(`Node "${node.dialogueId}" không có lựa chọn nào — dùng advance()`);
  }
  const choice = node.choices?.[choiceIndex];
  if (choice === undefined) {
    throw new DialogueError(
      `Node "${node.dialogueId}": không có lựa chọn thứ ${String(choiceIndex)} (có ${String(node.choices?.length ?? 0)})`,
    );
  }
  return step(scene, progress, choice.nextId, choice.triggerEvent != null ? [choice.triggerEvent] : [], index);
}

/** Bỏ qua cả scene. Vẫn gom đủ `triggerEvent` trên đường đi — Skip không được nuốt mất phần thưởng. */
export function skipScene(scene: DialogueScene, progress: DialogueProgress): DialogueProgress {
  const index = indexNodes(scene);
  let current = progress;
  while (!isFinished(current) && !current.truncated) {
    const node = nodeAt(scene, current, index);
    if (node === null) break;
    current = awaitingChoice(node)
      ? choose(scene, current, 0, index)
      : advance(scene, current, index);
  }
  return current;
}
