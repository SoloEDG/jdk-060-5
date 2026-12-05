import { Grid2X2, Lock, Pin as PinIcon } from 'lucide-react';
import type { TwinInstance, TwinLayout } from '../model/twin';

export interface UsedLocation {
  windowId: string;
  gapId: string;
}

/** 计算每件家具当前在排法中的位置（跨窗唯一） */
export function locatePieces(layout: TwinLayout | null): Map<string, UsedLocation> {
  const map = new Map<string, UsedLocation>();
  if (!layout) return map;
  for (const [windowId, windowLayout] of Object.entries(layout.windows)) {
    for (const [gapId, placement] of Object.entries(windowLayout)) {
      map.set(placement.pieceId, { windowId, gapId });
    }
  }
  return map;
}

function PieceCard({ instance, pieceId, location, armed, onChoose }: {
  instance: TwinInstance;
  pieceId: string;
  location?: UsedLocation;
  armed: boolean;
  onChoose: (pieceId: string, location?: UsedLocation) => void;
}) {
  const piece = instance.pieces.find(item => item.id === pieceId)!;
  const isContent = piece.kind !== 'furniture';
  const fixed = instance.windows.some(w => w.fixedPhraseIds.includes(pieceId));
  const isPivot = pieceId === 'B_KM';
  const label = isContent
    ? piece.text
    : piece.role === 'support' ? '承力' : '空条';
  return (
    <button
      type="button"
      className={[
        'twin-piece',
        piece.kind,
        location ? 'in-board' : 'in-case',
        armed ? 'armed' : '',
      ].join(' ')}
      aria-pressed={armed}
      aria-label={`${piece.note ?? piece.id}${location ? `，在窗 ${location.windowId} 缺口 ${location.gapId}` : '，在字箱'}`}
      onClick={() => onChoose(pieceId, location)}
      title={piece.note}
    >
      <span className="piece-main">
        {isContent ? <strong className={piece.kind === 'ligature' ? 'piece-lig-text' : ''}>{label}</strong>
          : <strong className="piece-furn-text">{piece.role === 'support' ? '承' : '弹'}</strong>}
        {fixed && <Lock size={11} className="piece-flag" aria-label="固定词组" />}
        {isPivot && <PinIcon size={11} className="piece-flag pin" aria-label="枢块" />}
      </span>
      <small className="piece-meta">
        {isContent ? `宽 ${piece.width} 分` : `弹 ${piece.min}–${piece.max}${piece.role === 'support' ? ' · 承力' : ''}`}
      </small>
      <small className="piece-status">{location ? `在版 ${location.windowId}·${location.gapId}` : '在匣可用'}</small>
    </button>
  );
}

export function TwinCaseRack({ instance, layout, armedPieceId, onChoose }: {
  instance: TwinInstance;
  layout: TwinLayout | null;
  armedPieceId: string | null;
  onChoose: (pieceId: string, location?: UsedLocation) => void;
}) {
  const locations = locatePieces(layout);
  const glyphs = instance.pieces.filter(p => p.kind === 'glyph');
  const ligatures = instance.pieces.filter(p => p.kind === 'ligature');
  const furniture = instance.pieces.filter(p => p.kind === 'furniture');
  const freeFurniture = furniture.filter(p => !locations.has(p.id)).length;

  const renderGroup = (title: string, ids: string[], hint: string) => (
    <div className="case-group">
      <div className="case-group-head"><span>{title}</span><small>{hint}</small></div>
      <div className="case-drawer">
        {ids.map(id => (
          <PieceCard
            key={id}
            instance={instance}
            pieceId={id}
            location={locations.get(id)}
            armed={armedPieceId === id}
            onChoose={onChoose}
          />
        ))}
      </div>
    </div>
  );

  return (
    <section className="panel twin-case-panel">
      <div className="panel-head">
        <h2><Grid2X2 size={17} /> 双窗字箱</h2>
        <span>家具 {freeFurniture} / {furniture.length} 在匣</span>
      </div>
      {renderGroup('独体字块', glyphs.map(p => p.id), '宽度各异')}
      {renderGroup('多字连体块', ligatures.map(p => p.id), '整块移动')}
      {renderGroup('弹性家具', furniture.map(p => p.id), '整段占用 · 跨度可调')}
      <p className="note">
        点一件家具再点窗上缺口落块；点「在版」卡片可定位到该缺口调跨度或移出。
        连体块与长句字序为版心固定组分；通关确认后家具逐件归还匣位。
      </p>
    </section>
  );
}
