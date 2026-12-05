import type {
  PinChoice,
  SolveResult,
  TwinInstance,
  TwinLayout,
  WindowLayout,
  WindowSpec,
} from '../model/twin';
import { checkLock, computeWindowGeometry } from './geometry';

interface SolveOptions {
  /**
   * 钉住一枚块后再算剩余空间。
   * 不传时采用局数据的 canonicalPin（题面允许的钉法）；
   * 显式传 null 表示不钉块、纯排算。
   */
  pin?: PinChoice | null;
  /** 每个窗最多收集多少个候选排法（联合回溯用） */
  candidateLimit?: number;
}

/**
 * 单窗候选排法枚举。
 * 搜索顺序固定：缺口按窗内顺序、家具按 instance.pieces 中家具数组顺序、
 * 跨度从小到大 —— 因此结果确定、可复现，首解即工单答案。
 * forbidden 为前序窗已占用的实物（跨窗唯一）。
 */
function enumerateWindow(
  instance: TwinInstance,
  window: WindowSpec,
  forbidden: ReadonlySet<string>,
  pin: PinChoice | undefined,
  limit: number,
): WindowLayout[] {
  const furniture = instance.pieces.filter(piece => piece.kind === 'furniture');
  const results: WindowLayout[] = [];
  const layout: WindowLayout = {};
  const usedHere = new Set<string>();
  const gapCount = window.gapIds.length;

  function dfs(gapIndex: number): boolean {
    if (results.length >= limit) return true; // 停止继续枚举
    if (gapIndex === gapCount) {
      const geometry = computeWindowGeometry(instance, window, layout);
      if (geometry.total !== window.width) return false;
      if (pin) {
        const start = geometry.contentStart[pin.pieceId];
        if (start === undefined || start !== pin.atX) return false;
      }
      for (const lock of window.locks) {
        if (!checkLock(instance, window, layout, lock).satisfied) return false;
      }
      results.push({ ...layout });
      return false; // 继续收集候选
    }

    const gapId = window.gapIds[gapIndex];
    const bearing = gapId === window.bearingGapId;

    for (const piece of furniture) {
      if (usedHere.has(piece.id) || forbidden.has(piece.id)) continue;
      if (bearing && piece.role !== 'support') continue;
      const low = piece.min ?? piece.width;
      const high = piece.max ?? piece.width;
      for (let span = low; span <= high; span += 1) {
        layout[gapId] = { pieceId: piece.id, span };
        usedHere.add(piece.id);
        dfs(gapIndex + 1);
        usedHere.delete(piece.id);
        delete layout[gapId];
        if (results.length >= limit) return true;
      }
    }
    return false;
  }

  dfs(0);
  return results;
}

/**
 * 联合求解两窗：逐窗枚举候选并做跨窗实物唯一性回溯。
 * 返回第一个满足全部硬约束（填满、承力、锁舌接通、钉位、实物不重用）的排法。
 */
export function solveTwin(instance: TwinInstance, options: SolveOptions = {}): SolveResult {
  const pin =
    options.pin === undefined ? instance.canonicalPin : options.pin;
  const limit = options.candidateLimit ?? 32;

  const combined: TwinLayout = { windows: {}, pin: pin ?? null };
  const usedAcross = new Set<string>();
  const acc: Record<string, WindowLayout> = {};
  let explored = 0;

  function joint(windowIndex: number): TwinLayout | null {
    if (windowIndex === instance.windows.length) {
      return { windows: { ...acc }, pin: pin ?? null };
    }
    const window = instance.windows[windowIndex];
    const windowPin = pin && pin.windowId === window.id ? pin : undefined;
    const candidates = enumerateWindow(instance, window, usedAcross, windowPin, limit);
    explored += candidates.length;

    for (const candidate of candidates) {
      const fids = Array.from(new Set(Object.values(candidate).map(placement => placement.pieceId)));
      if (fids.some(fid => usedAcross.has(fid))) continue;
      fids.forEach(fid => usedAcross.add(fid));
      acc[window.id] = candidate;
      const solved = joint(windowIndex + 1);
      if (solved) return solved;
      delete acc[window.id];
      fids.forEach(fid => usedAcross.delete(fid));
    }
    return null;
  }

  const layout = joint(0);
  if (!layout) {
    return {
      status: 'unsolvable',
      explored,
      reason:
        '在当前钉位与字箱实物下，两窗无法同时满足填满、承力与锁舌接通；' +
        '可用 diagnoseLayout 定位是断笔还是实体占用。',
    };
  }
  return { status: 'solved', layout, explored };
}

/** 不钉块的纯排算（用于对照：钉法是否真的改变余段解） */
export function solveTwinFree(instance: TwinInstance, limit = 32) {
  return solveTwin(instance, { pin: null, candidateLimit: limit });
}
