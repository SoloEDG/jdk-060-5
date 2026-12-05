import type {
  Diagnosis,
  LayoutIssue,
  TwinInstance,
  TwinLayout,
} from '../model/twin';
import { checkLock, computeWindowGeometry, getPiece } from './geometry';

/**
 * 对任意（可能不完整 / 被手改坏的）排法做机关诊断。
 * 根因只分两类：
 *  - stroke-break 断笔：锁舌坐标错开或笔画层不合；
 *  - occupancy 实体占用：缺口空、跨度越界、总宽不合、承力家具缺位、
 *    同一件实物跨窗重复占用、钉位冲突。
 */
export function diagnoseLayout(instance: TwinInstance, layout: TwinLayout | null | undefined): Diagnosis {
  const issues: LayoutIssue[] = [];
  const locks: Diagnosis['locks'] = [];
  const usedPieces: Diagnosis['usedPieces'] = [];
  const usedMap = new Map<string, { windowId: string; gapId: string }>();

  for (const window of instance.windows) {
    const windowLayout = layout?.windows[window.id];
    const geometry = computeWindowGeometry(instance, window, windowLayout);

    for (const gapId of window.gapIds) {
      const placement = windowLayout?.[gapId];
      if (!placement) {
        issues.push({
          category: 'occupancy',
          code: 'gap-empty',
          windowId: window.id,
          gapId,
          message: `窗 ${window.name} 的缺口 ${gapId} 还空着，须由一件家具整段占用。`,
        });
        continue;
      }
      const piece = getPiece(instance, placement.pieceId);
      if (!piece || piece.kind !== 'furniture') {
        issues.push({
          category: 'occupancy',
          code: 'piece-missing',
          windowId: window.id,
          gapId,
          pieceId: placement.pieceId,
          message: `缺口 ${gapId} 上的「${placement.pieceId}」不是字箱中的家具实物。`,
        });
        continue;
      }
      const lo = piece.min ?? piece.width;
      const hi = piece.max ?? piece.width;
      if (!Number.isInteger(placement.span) || placement.span < lo || placement.span > hi) {
        issues.push({
          category: 'occupancy',
          code: 'span-range',
          windowId: window.id,
          gapId,
          pieceId: piece.id,
          message: `「${piece.note ?? piece.id}」弹性跨度 ${placement.span} 超出整段范围 ${lo}–${hi}。`,
        });
      }
      const previous = usedMap.get(piece.id);
      if (previous) {
        issues.push({
          category: 'occupancy',
          code: 'duplicate-piece',
          windowId: window.id,
          gapId,
          pieceId: piece.id,
          message: `同一件家具「${piece.note ?? piece.id}」已在窗 ${previous.windowId} 的 ${previous.gapId} 占用，第二扇窗不能再用——实体只有一件。`,
        });
      } else {
        usedMap.set(piece.id, { windowId: window.id, gapId });
        usedPieces.push({ pieceId: piece.id, windowId: window.id, gapId });
      }

      if (gapId === window.bearingGapId && piece.role !== 'support') {
        issues.push({
          category: 'occupancy',
          code: 'support-missing',
          windowId: window.id,
          gapId,
          pieceId: piece.id,
          message: `窗 ${window.name} 承力边 ${gapId} 被普通家具占住，印版失去承力件，压杆时锁不住版。`,
        });
      }
    }

    if (geometry.total !== window.width) {
      issues.push({
        category: 'occupancy',
        code: 'width-fill',
        windowId: window.id,
        message: `窗 ${window.name} 已排总宽 ${geometry.total} 分，与窗宽 ${window.width} 分不合（差 ${window.width - geometry.total}）。`,
      });
    }

    for (const lock of window.locks) {
      const check = checkLock(instance, window, windowLayout, lock);
      locks.push(check);
      if (!check.satisfied) {
        if (!check.laneMatch) {
          issues.push({
            category: 'stroke-break',
            code: 'lane-mismatch',
            windowId: window.id,
            lockId: lock.id,
            offset: check.offset,
            message: `${lock.label}：两条笔画不在同一笔画层，锁舌无法咬合。`,
          });
        }
        if (check.offset !== 0 || check.laneMatch === false) {
          issues.push({
            category: 'stroke-break',
            code: 'tongue-offset',
            windowId: window.id,
            lockId: lock.id,
            offset: check.offset,
            message:
              check.offset === 0
                ? `${lock.label}：坐标已对齐但笔画层不合，仍是断笔。`
                : `${lock.label}：应接的笔画横向错开 ${Math.abs(check.offset)} 列（纸面坐标 ${check.xa} ↔ ${check.xb}），属断笔。`,
          });
        }
      }
    }

    if (layout?.pin && layout.pin.windowId === window.id) {
      const start = geometry.contentStart[layout.pin.pieceId];
      if (start === undefined || start !== layout.pin.atX) {
        issues.push({
          category: 'occupancy',
          code: 'pin-conflict',
          windowId: window.id,
          pieceId: layout.pin.pieceId,
          message: `钉位冲突：「${layout.pin.pieceId}」实际在第 ${start ?? '?'} 列，钉位要求第 ${layout.pin.atX} 列。`,
        });
      }
    }
  }

  return { ok: issues.length === 0, issues, locks, usedPieces };
}

export function groupIssues(diagnosis: Diagnosis) {
  return {
    brokenStrokes: diagnosis.issues.filter(issue => issue.category === 'stroke-break'),
    occupancy: diagnosis.issues.filter(issue => issue.category === 'occupancy'),
  };
}

export function verdictText(diagnosis: Diagnosis): string {
  if (diagnosis.ok) {
    return '两版均已锁紧：窗宽填满、承力家具到位、两件实物无重用，指定锁舌在纸面同层同列接通。';
  }
  const { brokenStrokes, occupancy } = groupIssues(diagnosis);
  const parts: string[] = [];
  if (brokenStrokes.length) parts.push(`断笔 ${brokenStrokes.length} 处（锁舌错开/错层）`);
  if (occupancy.length) parts.push(`实体占用 ${occupancy.length} 处（空段/越界/总宽/承力/争件/钉位）`);
  return `机关未通：${parts.join('；')}。`;
}
