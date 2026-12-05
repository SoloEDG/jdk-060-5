import { Pin, Lock } from 'lucide-react';
import type { TwinInstance, TwinLayout, WindowSpec } from '../model/twin';
import { checkLock, computeWindowGeometry, getPiece, laneY, mirrorX, UNIT_PX } from '../lib/geometry';

const STRIP_H = 86;
const SVG_H = 104;

/**
 * 排版盘（印版方向）：按纸面几何做水平镜像，字面 scaleX(-1)，
 * 与真实凸版反字一致；缺口可点选落家具。
 */
export function TwinPlate({ instance, window: spec, layout, selectedGapId, armedPieceId, onGapClick }: {
  instance: TwinInstance;
  window: WindowSpec;
  layout: TwinLayout | null;
  selectedGapId: string | null;
  armedPieceId: string | null;
  onGapClick: (gapId: string) => void;
}) {
  const windowLayout = layout?.windows[spec.id];
  const geometry = computeWindowGeometry(instance, spec, windowLayout);
  const trackWidth = spec.width * UNIT_PX;
  const isPinned = (pieceId: string) => layout?.pin?.windowId === spec.id && layout.pin.pieceId === pieceId;

  return (
    <div className="twin-plate">
      <div className="twin-plate-meta">
        <span className="twin-window-name">{spec.name}</span>
        <span className="twin-window-part">版心「{spec.sentencePart}」</span>
        <span className="twin-plate-dir">印版方向 · 左右镜像</span>
      </div>
      <div className="twin-track-scroll">
        <div className="twin-track" style={{ width: trackWidth, height: STRIP_H }}>
          {geometry.segments.map(segment => {
            const plateLeft = (spec.width - segment.x - segment.width) * UNIT_PX;
            const widthPx = Math.max(segment.width * UNIT_PX, segment.kind === 'gap' ? 26 : 0);
            if (segment.kind === 'gap') {
              const placement = windowLayout?.[segment.id];
              const piece = placement ? getPiece(instance, placement.pieceId) : undefined;
              const bearing = segment.id === spec.bearingGapId;
              const selected = selectedGapId === segment.id;
              return (
                <button
                  key={segment.id}
                  type="button"
                  className={[
                    'twin-gap',
                    placement ? 'filled' : 'empty',
                    piece?.role === 'support' ? 'support' : 'spacer',
                    bearing ? 'bearing' : '',
                    selected ? 'selected' : '',
                    armedPieceId && !placement ? 'armed-target' : '',
                  ].join(' ')}
                  style={{ left: plateLeft, width: widthPx, height: STRIP_H }}
                  aria-label={`${spec.name} 缺口 ${segment.id}${bearing ? '（承力边）' : ''}${placement ? `，${piece?.note ?? placement.pieceId} 跨度 ${placement.span}` : '，空缺口'}`}
                  aria-pressed={selected}
                  onClick={() => onGapClick(segment.id)}
                >
                  {placement && piece ? (
                    <>
                      <span className="gap-role">{piece.role === 'support' ? '承' : '弹'}</span>
                      <span className="gap-span">{placement.span}</span>
                      {bearing && <span className="gap-bearing-flag">承力边</span>}
                    </>
                  ) : (
                    <span className="gap-plus">＋</span>
                  )}
                </button>
              );
            }
            const piece = getPiece(instance, segment.pieceId);
            const ports = piece?.ports ?? [];
            const fixed = spec.fixedPhraseIds.includes(segment.pieceId);
            return (
              <div
                key={segment.id}
                className={['twin-content', piece?.kind === 'ligature' ? 'ligature' : 'single', fixed ? 'fixed-phrase' : '', isPinned(segment.pieceId) ? 'pinned' : ''].join(' ')}
                style={{ left: plateLeft, width: widthPx, height: STRIP_H }}
              >
                {fixed && <Lock size={11} className="content-badge lock-badge" aria-label="固定可读词组" />}
                {isPinned(segment.pieceId) && <Pin size={12} className="content-badge pin-badge" aria-label="已钉住" />}
                <b className="content-glyph" style={{ transform: 'scaleX(-1)' }}>{piece?.text}</b>
                <span className="content-width">{segment.width}分</span>
                {ports.map(port => (
                  <i
                    key={port.id}
                    className="port-dot"
                    title={`锁舌端口 ${port.id} · 笔画层 ${port.lane + 1}`}
                    style={{
                      left: `${((segment.width - port.x) / segment.width) * 100}%`,
                      top: `${(laneY(port.lane, STRIP_H) / STRIP_H) * 100}%`,
                    }}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * 试印纸（纸面真实方向）：文字正立，家具段画成斜线空白，
 * 锁舌用朱砂桥线/错开虚线叠加，按坐标验机关。
 */
export function TwinProof({ instance, layout, stamped }: {
  instance: TwinInstance;
  layout: TwinLayout | null;
  stamped: boolean;
}) {
  const allChecks = instance.windows.flatMap(window =>
    window.locks.map(lock => ({ window, check: checkLock(instance, window, layout?.windows[window.id], lock) })),
  );
  const allPass = allChecks.every(item => item.check.satisfied)
    && instance.windows.every(window => {
      const geom = computeWindowGeometry(instance, window, layout?.windows[window.id]);
      return geom.total === window.width;
    });

  return (
    <div className={'twin-proof' + (stamped ? ' stamped' : '')}>
      <div className="proof-head">
        <span>试印纸 · 真实方向</span>
        <span className={stamped ? (allPass ? 'stamp-pass' : 'stamp-fail') : 'proof-idle'}>
          {stamped ? (allPass ? '验印通过' : '机关未通') : '未压印'}
        </span>
      </div>
      {instance.windows.map(window => {
        const windowLayout = layout?.windows[window.id];
        const geometry = computeWindowGeometry(instance, window, windowLayout);
        const svgW = window.width * UNIT_PX;
        return (
          <div className="proof-strip" key={window.id}>
            <div className="proof-strip-label">{window.name} · 纸宽 {window.width} 分</div>
            <svg viewBox={`0 0 ${svgW} ${SVG_H}`} className="proof-svg" role="img" aria-label={`${window.name}试印印迹与锁舌接通图`}>
              <defs>
                <pattern id={`twin-hatch-${window.id}`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <rect width="8" height="8" fill="#efe4c8" />
                  <line x1="0" y1="0" x2="0" y2="8" stroke="#c3ab77" strokeWidth="2.4" />
                </pattern>
              </defs>
              {/* 窗宽尺底 */}
              <rect x={0} y={4} width={svgW} height={SVG_H - 8} rx={6} fill="#f7efdc" stroke="#c9b489" />
              {geometry.segments.map(segment => {
                const x = segment.x * UNIT_PX;
                const w = segment.width * UNIT_PX;
                if (segment.kind === 'gap') {
                  const piece = segment.pieceId ? getPiece(instance, segment.pieceId) : undefined;
                  const support = piece?.role === 'support';
                  return (
                    <g key={segment.id}>
                      <rect
                        x={x + 1} y={10} width={Math.max(w - 2, 2)} height={SVG_H - 20} rx={3}
                        fill={support ? 'rgba(156,46,32,0.12)' : `url(#twin-hatch-${window.id})`}
                        stroke={support ? '#9c2e20' : '#b39a6b'}
                        strokeWidth={support ? 1.6 : 1}
                        strokeDasharray={support ? undefined : '3 2'}
                      />
                      {w >= 22 && (
                        <text x={x + w / 2} y={SVG_H / 2 + 4} textAnchor="middle" className="proof-furn-text">
                          {piece ? `${support ? '承' : '弹'}${segment.span}` : '空'}
                        </text>
                      )}
                    </g>
                  );
                }
                const piece = getPiece(instance, segment.pieceId);
                return (
                  <g key={segment.id}>
                    <rect x={x + 1} y={10} width={w - 2} height={SVG_H - 20} rx={3}
                      fill={piece?.kind === 'ligature' ? '#f3e3c2' : '#fbf5e6'}
                      stroke={piece?.kind === 'ligature' ? '#8a6a3c' : '#c2ab7d'} strokeWidth={piece?.kind === 'ligature' ? 1.6 : 1} />
                    {piece?.text && (
                      <text x={x + w / 2} y={SVG_H / 2 + 9} textAnchor="middle"
                        className={piece.kind === 'ligature' ? 'proof-glyph lig' : 'proof-glyph'}>
                        {piece.text}
                      </text>
                    )}
                  </g>
                );
              })}
              {/* 锁舌接通 / 错开叠加 */}
              {window.locks.map(lock => {
                const check = checkLock(instance, window, windowLayout, lock);
                const laneA = getPiece(instance, lock.a.pieceId)?.ports?.find(p => p.id === lock.a.portId)?.lane ?? 0;
                const laneB = getPiece(instance, lock.b.pieceId)?.ports?.find(p => p.id === lock.b.portId)?.lane ?? 0;
                const yA = laneY(laneA, SVG_H);
                const yB = laneY(laneB, SVG_H);
                const xa = check.xa * UNIT_PX;
                const xb = check.xb * UNIT_PX;
                const color = check.satisfied ? '#9c2e20' : '#b3402a';
                const ia = window.contentIds.indexOf(lock.a.pieceId);
                const ib = window.contentIds.indexOf(lock.b.pieceId);
                const leftPieceId = ia <= ib ? lock.a.pieceId : lock.b.pieceId;
                const leftSegment = geometry.segments.find(seg => seg.kind === 'content' && seg.id === leftPieceId);
                const leftEdgeX = leftSegment ? (leftSegment.x + leftSegment.width) * UNIT_PX : Math.min(xa, xb);
                return (
                  <g key={lock.id} className="lock-overlay">
                    {check.satisfied ? (
                      <>
                        <line x1={leftEdgeX} y1={yA} x2={xa} y2={yA} stroke={color} strokeWidth={3.6} strokeLinecap="round" />
                        <circle cx={xa} cy={yA} r={4.8} fill={color} />
                        <circle cx={xb} cy={yB} r={4.8} fill="none" stroke={color} strokeWidth={2} />
                        <text x={(leftEdgeX + xa) / 2} y={yA - 9} textAnchor="middle" className="lock-ok-text">锁舌通</text>
                      </>
                    ) : (
                      <>
                        <line x1={xa} y1={yA} x2={xb} y2={yB} stroke={color} strokeWidth={2.4} strokeDasharray="6 4" />
                        <circle cx={xa} cy={yA} r={4.4} fill={color} />
                        <circle cx={xb} cy={yB} r={4.4} fill="#f7efdc" stroke={color} strokeWidth={2} />
                        <text x={(xa + xb) / 2} y={Math.min(yA, yB) - 8} textAnchor="middle" className="lock-bad-text">
                          错开 {Math.abs(check.offset)} 列
                        </text>
                      </>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        );
      })}
      <p className="proof-legend">
        <i className="lg-single" />独体 <i className="lg-lig" />连体块
        <i className="lg-gap" />弹性家具（空白段） <i className="lg-support" />承力家具
        <i className="lg-lock" />接通锁舌
      </p>
    </div>
  );
}

/** 供外部复用：把纸面 x 转成镜像 x（排版盘定位用） */
export { mirrorX };
