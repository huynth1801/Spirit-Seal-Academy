import { describe, expect, it } from 'vitest';
import {
  clearSave,
  deserialize,
  loadGame,
  SAVE_KEY,
  SAVE_VERSION,
  saveGame,
  serialize,
  type SaveStorage,
} from './save';
import { createNewGame, recruitCompanion, unlockBranch, unlockMap , type GameState } from './progression';
import type { Companion } from './types';

const SAVED_AT = '2026-12-28T10:00:00.000Z';

class MemoryStorage implements SaveStorage {
  private readonly map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

/** Storage mô phỏng chế độ riêng tư của Safari: ném lỗi khi ghi. */
class ThrowingStorage implements SaveStorage {
  constructor(private readonly on: 'read' | 'write' | 'remove') {}
  getItem(): string | null {
    if (this.on === 'read') throw new Error('SecurityError: truy cập storage bị chặn');
    return null;
  }
  setItem(): void {
    if (this.on === 'write') throw new Error('QuotaExceededError');
  }
  removeItem(): void {
    if (this.on === 'remove') throw new Error('SecurityError');
  }
}

const comp: Companion = {
  instanceId: 'c1',
  monsterId: 'cuong_thu',
  nickname: 'Mập',
  element: 'none',
  level: 3,
  bond: 35,
  bondFloor: 30,
};

const richState = (): GameState => {
  let s = unlockBranch(unlockMap(createNewGame(777), 'map1_rung_tap_su'), 'fire');
  s = recruitCompanion(s, comp).state;
  return s;
};

describe('serialize / deserialize', () => {
  it('đi một vòng giữ nguyên toàn bộ state', () => {
    const before = richState();
    const after = deserialize(serialize(before, SAVED_AT));
    expect(after.status).toBe('ok');
    if (after.status !== 'ok') throw new Error('unreachable');
    expect(after.state).toEqual(before);
  });

  it('giữ đúng tên tự đặt, cấp và sàn Bond của đồng hành', () => {
    const r = deserialize(serialize(richState(), SAVED_AT));
    if (r.status !== 'ok') throw new Error('unreachable');
    expect(r.state.party[0]).toEqual(comp);
  });

  it('ghi kèm version và thời điểm lưu', () => {
    const raw: unknown = JSON.parse(serialize(createNewGame(1), SAVED_AT));
    expect(raw).toMatchObject({ version: SAVE_VERSION, savedAt: SAVED_AT });
  });
});

describe('deserialize — dữ liệu hỏng', () => {
  it('JSON không parse được -> corrupt kèm lý do', () => {
    const r = deserialize('{không phải json');
    expect(r.status).toBe('corrupt');
    if (r.status !== 'corrupt') throw new Error('unreachable');
    expect(r.detail).toMatch(/JSON hỏng/);
  });

  it('chuỗi rỗng -> corrupt chứ không văng lỗi', () => {
    expect(deserialize('').status).toBe('corrupt');
  });

  it.each(['null', '42', '"text"', '[]'])('JSON hợp lệ nhưng sai kiểu gốc (%s) -> corrupt', (raw) => {
    expect(deserialize(raw).status).toBe('corrupt');
  });

  it('thiếu hẳn field state -> corrupt, chỉ rõ vị trí', () => {
    const r = deserialize(JSON.stringify({ version: SAVE_VERSION, savedAt: SAVED_AT }));
    if (r.status !== 'corrupt') throw new Error('unreachable');
    expect(r.detail).toMatch(/state/);
  });

  it('version khác -> corrupt (bản save cũ không được đọc nhầm thành hợp lệ)', () => {
    const file: unknown = JSON.parse(serialize(createNewGame(1), SAVED_AT));
    const bumped = { ...(file as Record<string, unknown>), version: 99 };
    const r = deserialize(JSON.stringify(bumped));
    expect(r.status).toBe('corrupt');
    if (r.status !== 'corrupt') throw new Error('unreachable');
    expect(r.detail).toMatch(/version/);
  });

  it('người chơi sửa tay bond vượt trần -> corrupt', () => {
    const file = JSON.parse(serialize(richState(), SAVED_AT)) as {
      state: { party: Array<Record<string, unknown>> };
    };
    file.state.party[0]!['bond'] = 99_999;
    const r = deserialize(JSON.stringify(file));
    expect(r.status).toBe('corrupt');
    if (r.status !== 'corrupt') throw new Error('unreachable');
    expect(r.detail).toMatch(/party\.0\.bond/);
  });

  it('nhét 3 đồng hành vào đội (trần là 2) -> corrupt', () => {
    const file = JSON.parse(serialize(richState(), SAVED_AT)) as {
      state: { party: Companion[] };
    };
    file.state.party = [comp, comp, comp];
    expect(deserialize(JSON.stringify(file)).status).toBe('corrupt');
  });

  it('hệ nguyên tố không có trong danh mục -> corrupt', () => {
    const file = JSON.parse(serialize(richState(), SAVED_AT)) as {
      state: { party: Array<Record<string, unknown>> };
    };
    file.state.party[0]!['element'] = 'bang';
    expect(deserialize(JSON.stringify(file)).status).toBe('corrupt');
  });

  it('kho đồ số lượng âm -> corrupt', () => {
    const file = JSON.parse(serialize(createNewGame(1), SAVED_AT)) as {
      state: { inventory: Record<string, number> };
    };
    file.state.inventory['ngoc_thuong'] = -5;
    expect(deserialize(JSON.stringify(file)).status).toBe('corrupt');
  });

  it('thiếu một map trong danh sách -> corrupt', () => {
    const file = JSON.parse(serialize(createNewGame(1), SAVED_AT)) as {
      state: { maps: Record<string, unknown> };
    };
    delete file.state.maps['map4_dinh_phong_an'];
    expect(deserialize(JSON.stringify(file)).status).toBe('corrupt');
  });
});

describe('saveGame / loadGame', () => {
  it('ghi rồi đọc lại ra đúng state', () => {
    const storage = new MemoryStorage();
    const state = richState();
    expect(saveGame(storage, state, SAVED_AT)).toBe(true);
    const r = loadGame(storage);
    expect(r.status).toBe('ok');
    if (r.status !== 'ok') throw new Error('unreachable');
    expect(r.state).toEqual(state);
  });

  it('ghi vào đúng khoá SAVE_KEY', () => {
    const storage = new MemoryStorage();
    saveGame(storage, createNewGame(1), SAVED_AT);
    expect(storage.getItem(SAVE_KEY)).not.toBeNull();
  });

  it('chưa có save -> empty, KHÔNG phải corrupt', () => {
    expect(loadGame(new MemoryStorage())).toEqual({ status: 'empty' });
  });

  it('giá trị rỗng trong storage -> empty', () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, '');
    expect(loadGame(storage)).toEqual({ status: 'empty' });
  });

  it('storage ném lỗi lúc GHI -> trả false chứ không làm sập game', () => {
    expect(saveGame(new ThrowingStorage('write'), createNewGame(1), SAVED_AT)).toBe(false);
  });

  it('storage ném lỗi lúc ĐỌC -> corrupt kèm lý do, không sập', () => {
    const r = loadGame(new ThrowingStorage('read'));
    expect(r.status).toBe('corrupt');
    if (r.status !== 'corrupt') throw new Error('unreachable');
    expect(r.detail).toMatch(/Không đọc được storage/);
  });

  it('ghi đè save cũ bằng save mới', () => {
    const storage = new MemoryStorage();
    saveGame(storage, createNewGame(1), SAVED_AT);
    saveGame(storage, createNewGame(2), SAVED_AT);
    const r = loadGame(storage);
    if (r.status !== 'ok') throw new Error('unreachable');
    expect(r.state.runSeed).toBe(2);
  });
});

describe('clearSave', () => {
  it('xoá xong thì load trả empty', () => {
    const storage = new MemoryStorage();
    saveGame(storage, createNewGame(1), SAVED_AT);
    expect(clearSave(storage)).toBe(true);
    expect(loadGame(storage)).toEqual({ status: 'empty' });
  });

  it('storage ném lỗi lúc xoá -> trả false, không sập', () => {
    expect(clearSave(new ThrowingStorage('remove'))).toBe(false);
  });
});


describe('unlockedNodes trong bản lưu', () => {
  /** Bản lưu ghi TRƯỚC khi có cây kỹ năng — không được làm hỏng cả ván. */
  const bảnCũ = (): Record<string, unknown> => {
    const o = JSON.parse(JSON.stringify(createNewGame(7))) as Record<string, unknown>;
    delete o['unlockedNodes'];
    return o;
  };
  /** Nhét một `state` thô vào storage, bọc đúng khung version như bản ghi thật. */
  const memStorage = (state: unknown): MemoryStorage => {
    const st = new MemoryStorage();
    st.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, savedAt: SAVED_AT, state }));
    return st;
  };

  it('thiếu trường thì về mảng rỗng, KHÔNG coi là hỏng', () => {
    const r = loadGame(memStorage(bảnCũ()));
    expect(r.status).toBe('ok');
    expect(r.status === 'ok' && r.state.unlockedNodes).toEqual([]);
  });

  it('kiểu sai (chuỗi thay vì mảng) cũng về rỗng thay vì vứt cả bản lưu', () => {
    const o = { ...bảnCũ(), unlockedNodes: 'H1' };
    const r = loadGame(memStorage(o));
    expect(r.status).toBe('ok');
    expect(r.status === 'ok' && r.state.unlockedNodes).toEqual([]);
  });

  it('phần tử rỗng làm hỏng cả mảng → về rỗng, không nhận node ma', () => {
    const r = loadGame(memStorage({ ...bảnCũ(), unlockedNodes: ['H1', ''] }));
    expect(r.status === 'ok' && r.state.unlockedNodes).toEqual([]);
  });

  it('danh sách hợp lệ thì giữ nguyên đúng thứ tự', () => {
    const r = loadGame(memStorage({ ...bảnCũ(), unlockedNodes: ['H1', 'H2', 'L6'] }));
    expect(r.status === 'ok' && r.state.unlockedNodes).toEqual(['H1', 'H2', 'L6']);
  });

  it('ghi rồi đọc lại giữ nguyên node đã mở', () => {
    const s = { ...createNewGame(3), unlockedNodes: ['H1', 'L6'] };
    const st = new MemoryStorage();
    saveGame(st, s, SAVED_AT);
    const r = loadGame(st);
    expect(r.status === 'ok' && r.state.unlockedNodes).toEqual(['H1', 'L6']);
  });
});
