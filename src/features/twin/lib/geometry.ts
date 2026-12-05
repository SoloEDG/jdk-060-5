import type {
  LockCheck,
  LockSpec,
  Piece,
  TwinInstance,
  WindowGeometry,
  WindowLayout,
  WindowSpec,
} from '../model/twin';

export function getPiece(instance: TwinInstance, pieceId: string): Piece | undefined {
  return instance.pieces.find(piece => piece.id === pieceId);
}

/** 计算一窗在纸面阅读方向上的段坐标（缺放的缺口按宽度 0 处理） */
export function computeWindowGeometry(
  instance: TwinInstance,
  window: WindowSpec,
  layout: WindowLayout | undefined,
): WindowGeometry {
  const segments: WindowGeometry['segments'] = [];
  const contentStart: Record<string, number> = {};
  let x = 0;
  let spanSum = 0;
  let contentSum = 0;

  for (let i = 0; i < window.contentIds.length; i += 1) {
    const gapId = window.gapIds[i];
    const placement = layout?.[gapId];
    const gapWidth = placement?.span ?? 0;
    spanSum += gapWidth;
    segments.push({
      kind: 'gap',
      id: gapId,
      pieceId: placement?.pieceId ?? '',
      x,
      width: gapWidth,
      span: placement?.span,
    });
    x += gapWidth;

    const contentId = window.contentIds[i];
    const piece = getPiece(instance, contentId);
    const width = piece?.width ?? 0;
    contentSum += width;
    contentStart[contentId] = x;
    segments.push({ kind: 'content', id: contentId, pieceId: contentId, x, width });
    x += width;
  }

  // 末尾承力缺口
  const tailGapId = window.gapIds[window.gapIds.length - 1];
  const tail = layout?.[tailGapId];
  const tailWidth = tail?.span ?? 0;
  spanSum += tailWidth;
  segments.push({
    kind: 'gap',
    id: tailGapId,
    pieceId: tail?.pieceId ?? '',
    x,
    width: tailWidth,
    span: tail?.span,
  });
  x += tailWidth;

  return { window, segments, contentStart, total: x, spanSum, contentSum };
}

export function portPaperX(
  instance: TwinInstance,
  geometry: WindowGeometry,
  pieceId: string,
  portId: string,
): number {
  const piece = getPiece(instance, pieceId);
  const port = piece?.ports?.find(candidate => candidate.id === portId);
  const start = geometry.contentStart[pieceId] ?? 0;
  return start + (port?.x ?? 0);
}

function portLane(instance: TwinInstance, pieceId: string, portId: string) {
  const piece = getPiece(instance, pieceId);
  return piece?.ports?.find(candidate => candidate.id === portId)?.lane ?? 0;
}

/**
 * 校验一条锁舌。对相邻内容块之间的锁，同时给出接通所需的家具跨度
 * requiredSpan = x_左舌 - x_右槽 - w_左块。
 */
export function checkLock(
  instance: TwinInstance,
  window: WindowSpec,
  layout: WindowLayout | undefined,
  lock: LockSpec,
): LockCheck {
  const geometry = computeWindowGeometry(instance, window, layout);
  const xa = portPaperX(instance, geometry, lock.a.pieceId, lock.a.portId);
  const xb = portPaperX(instance, geometry, lock.b.pieceId, lock.b.portId);
  const laneA = portLane(instance, lock.a.pieceId, lock.a.portId);
  const laneB = portLane(instance, lock.b.pieceId, lock.b.portId);
  const laneMatch = laneA === laneB;
  const offset = xb - xa;

  let requiredSpan: number | undefined;
  let jointGapId: string | undefined;
  const ia = window.contentIds.indexOf(lock.a.pieceId);
  const ib = window.contentIds.indexOf(lock.b.pieceId);
  if (ia !== -1 && ib !== -1 && Math.abs(ia - ib) === 1) {
    const leftIndex = Math.min(ia, ib);
    const leftPieceId = window.contentIds[leftIndex];
    const leftPort =
      lock.a.pieceId === leftPieceId ? lock.a.portId : lock.b.portId;
    const rightPort =
      lock.a.pieceId === leftPieceId ? lock.b.portId : lock.a.portId;
    const leftX =
      getPiece(instance, leftPieceId)?.ports?.find(port => port.id === leftPort)?.x ?? 0;
    const rightPieceId = window.contentIds[leftIndex + 1];
    const rightX =
      getPiece(instance, rightPieceId)?.ports?.find(port => port.id === rightPort)?.x ?? 0;
    const leftWidth = getPiece(instance, leftPieceId)?.width ?? 0;
    requiredSpan = leftX - rightX - leftWidth;
    jointGapId = window.gapIds[leftIndex + 1];
  }

  return {
    lock,
    satisfied: xa === xb && laneMatch,
    laneMatch,
    xa,
    xb,
    offset,
    requiredSpan,
    jointGapId,
  };
}

/** 纸面坐标 → 印版镜像坐标（水平翻转），用于“真实方向”的印版视图 */
export function mirrorX(paperX: number, windowWidth: number): number {
  return windowWidth - paperX;
}

/** 4 层笔画在 SVG 条带中的纵向中心 */
export function laneY(lane: number, height: number): number {
  const pad = 14;
  const row = (height - pad * 2) / 4;
  return pad + row * lane + row / 2;
}

/** 把“分”换算成像素（窗条 SVG 用） */
export const UNIT_PX = 22;
