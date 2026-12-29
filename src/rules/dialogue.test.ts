import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  advance,
  awaitingChoice,
  choose,
  DialogueError,
  indexNodes,
  isFinished,
  MAX_STEPS,
  nodeAt,
  skipScene,
  startScene,
  type DialogueNode,
  type DialogueScene,
} from './dialogue';

const node = (over: Partial<DialogueNode> & Pick<DialogueNode, 'dialogueId'>): DialogueNode => ({
  speaker: 'player',
  line: 'câu thoại',
  nextId: null,
  ...over,
});

const scene = (nodes: readonly DialogueNode[]): DialogueScene => ({
  sceneId: 'test',
  map: 'map0_truong_hoc',
  skippable: true,
  nodes,
});

const LINEAR = scene([
  node({ dialogueId: 'a', nextId: 'b', triggerEvent: 'objective_set:A' }),
  node({ dialogueId: 'b', nextId: 'c' }),
  node({ dialogueId: 'c', nextId: null, triggerEvent: 'return_to_hub' }),
]);

const BRANCHED = scene([
  node({
    dialogueId: 'q',
    nextId: 'fallback',
    choices: [
      { label: 'Nhận', nextId: 'yes', triggerEvent: 'unlock_feature:x' },
      { label: 'Từ chối', nextId: 'no' },
    ],
  }),
  node({ dialogueId: 'yes', nextId: null }),
  node({ dialogueId: 'no', nextId: null }),
  node({ dialogueId: 'fallback', nextId: null }),
]);

describe('indexNodes', () => {
  it('tra được node theo id', () => {
    expect(indexNodes(LINEAR).get('b')?.dialogueId).toBe('b');
  });

  it('phát hiện dialogueId trùng — dữ liệu hỏng phải báo ngay', () => {
    const dup = scene([node({ dialogueId: 'a' }), node({ dialogueId: 'a' })]);
    expect(() => indexNodes(dup)).toThrow(DialogueError);
    expect(() => indexNodes(dup)).toThrow(/dialogueId trùng "a"/);
  });
});

describe('startScene', () => {
  it('bắt đầu ở node đầu tiên và gom luôn triggerEvent của nó', () => {
    const p = startScene(LINEAR);
    expect(p.nodeId).toBe('a');
    expect(p.emitted).toEqual(['objective_set:A']);
    expect(p.truncated).toBe(false);
  });

  it('scene rỗng thì ném DialogueError chứ không trả progress hỏng', () => {
    expect(() => startScene(scene([]))).toThrow(/không có node nào/);
  });

  it('node đầu không có triggerEvent thì emitted rỗng', () => {
    expect(startScene(BRANCHED).emitted).toEqual([]);
  });
});

describe('advance', () => {
  it('đi hết mạch thẳng rồi kết thúc, gom đủ sự kiện theo thứ tự', () => {
    let p = startScene(LINEAR);
    p = advance(LINEAR, p);
    expect(p.nodeId).toBe('b');
    p = advance(LINEAR, p);
    expect(p.nodeId).toBe('c');
    expect(p.emitted).toEqual(['objective_set:A', 'return_to_hub']);
    p = advance(LINEAR, p);
    expect(isFinished(p)).toBe(true);
  });

  it('advance trên scene đã kết thúc trả nguyên progress, không văng lỗi', () => {
    let p = startScene(LINEAR);
    for (let i = 0; i < 5; i += 1) p = advance(LINEAR, p);
    expect(advance(LINEAR, p)).toBe(p);
  });

  it('từ chối advance khi node đang chờ lựa chọn', () => {
    expect(() => advance(BRANCHED, startScene(BRANCHED))).toThrow(/dùng choose\(\)/);
  });

  it('nextId trỏ tới node không tồn tại thì báo rõ scene và id', () => {
    const broken = scene([node({ dialogueId: 'a', nextId: 'khong_ton_tai' })]);
    expect(() => advance(broken, startScene(broken))).toThrow(/nextId "khong_ton_tai" không tồn tại/);
  });

  it('chu trình trong dữ liệu bị cắt ở MAX_STEPS thay vì treo game', () => {
    const cyclic = scene([node({ dialogueId: 'a', nextId: 'b' }), node({ dialogueId: 'b', nextId: 'a' })]);
    let p = startScene(cyclic);
    for (let i = 0; i < MAX_STEPS + 10 && !isFinished(p); i += 1) p = advance(cyclic, p);
    expect(p.truncated).toBe(true);
    expect(isFinished(p)).toBe(true);
    expect(p.steps).toBeLessThanOrEqual(MAX_STEPS + 1);
  });
});

describe('choose', () => {
  it('awaitingChoice đúng với node có lựa chọn và sai với node thường', () => {
    expect(awaitingChoice(nodeAt(BRANCHED, startScene(BRANCHED)))).toBe(true);
    expect(awaitingChoice(nodeAt(LINEAR, startScene(LINEAR)))).toBe(false);
    expect(awaitingChoice(null)).toBe(false);
  });

  it('choices ĐÈ nextId của node — không rơi vào fallback', () => {
    const p = choose(BRANCHED, startScene(BRANCHED), 1);
    expect(p.nodeId).toBe('no');
  });

  it('phát triggerEvent gắn trên lựa chọn', () => {
    expect(choose(BRANCHED, startScene(BRANCHED), 0).emitted).toEqual(['unlock_feature:x']);
  });

  it('lựa chọn không có triggerEvent thì không phát gì', () => {
    expect(choose(BRANCHED, startScene(BRANCHED), 1).emitted).toEqual([]);
  });

  it.each([-1, 2, 99])('chỉ số lựa chọn ngoài phạm vi (%i) báo lỗi kèm số lựa chọn thật', (idx) => {
    expect(() => choose(BRANCHED, startScene(BRANCHED), idx)).toThrow(/không có lựa chọn thứ .* \(có 2\)/);
  });

  it('từ chối choose trên node không có lựa chọn', () => {
    expect(() => choose(LINEAR, startScene(LINEAR), 0)).toThrow(/dùng advance\(\)/);
  });
});

describe('skipScene', () => {
  it('nhảy thẳng tới cuối nhưng VẪN gom đủ triggerEvent trên đường đi', () => {
    const p = skipScene(LINEAR, startScene(LINEAR));
    expect(isFinished(p)).toBe(true);
    expect(p.emitted).toEqual(['objective_set:A', 'return_to_hub']);
  });

  it('gặp node lựa chọn thì lấy nhánh đầu tiên và phát sự kiện của nhánh đó', () => {
    const p = skipScene(BRANCHED, startScene(BRANCHED));
    expect(isFinished(p)).toBe(true);
    expect(p.emitted).toEqual(['unlock_feature:x']);
  });

  it('không treo trên dữ liệu có chu trình', () => {
    const cyclic = scene([node({ dialogueId: 'a', nextId: 'b' }), node({ dialogueId: 'b', nextId: 'a' })]);
    const p = skipScene(cyclic, startScene(cyclic));
    expect(p.truncated).toBe(true);
  });
});

/**
 * Chạy thật 18 scene trong `data/dialogue/`. Đây là lưới an toàn cho KỊCH BẢN:
 * sửa thoại mà trỏ sai nextId thì test đỏ ngay, không đợi tới lúc chơi mới phát hiện.
 */
describe('chạy thật dữ liệu data/dialogue/', () => {
  const dir = join(process.cwd(), 'data', 'dialogue');
  const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();

  it('tìm thấy đủ 18 file scene', () => {
    expect(files).toHaveLength(18);
  });

  it.each(files)('%s: chạy trọn scene không lỗi, không bị cắt vì chu trình', (file) => {
    const raw: unknown = JSON.parse(readFileSync(join(dir, file), 'utf-8'));
    const s = raw as DialogueScene;

    expect(s.sceneId, 'thiếu sceneId').toBeTruthy();
    expect(s.nodes.length, 'scene không có node').toBeGreaterThan(0);
    expect(() => indexNodes(s)).not.toThrow();

    const end = skipScene(s, startScene(s));
    expect(end.truncated, `${file} có chu trình hoặc dài quá ${String(MAX_STEPS)} bước`).toBe(false);
    expect(isFinished(end)).toBe(true);
  });

  it('mọi nhánh lựa chọn đều dẫn tới node có thật', () => {
    for (const file of files) {
      const s = JSON.parse(readFileSync(join(dir, file), 'utf-8')) as DialogueScene;
      const index = indexNodes(s);
      for (const n of s.nodes) {
        for (const c of n.choices ?? []) {
          expect(index.has(c.nextId), `${file}:${n.dialogueId} -> "${c.nextId}"`).toBe(true);
        }
      }
    }
  });

  it('mọi nextId khác null đều dẫn tới node có thật', () => {
    for (const file of files) {
      const s = JSON.parse(readFileSync(join(dir, file), 'utf-8')) as DialogueScene;
      const index = indexNodes(s);
      for (const n of s.nodes) {
        if (n.nextId !== null) {
          expect(index.has(n.nextId), `${file}:${n.dialogueId} -> "${n.nextId}"`).toBe(true);
        }
      }
    }
  });
});
