import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCheck,
  Minus,
  PackageCheck,
  Pin,
  Play,
  Plus,
  Trash2,
  Wand2,
} from 'lucide-react';
import { twinCase } from '../model/twinCase';
import type { PinChoice, TwinLayout } from '../model/twin';
import { diagnoseLayout } from '../lib/diagnose';
import { solveTwin } from '../lib/solver';
import { computeWindowGeometry } from '../lib/geometry';
import { readTwinArchive, writeTwinConfirmation, type TwinConfirmation } from '../lib/archive';
import { TwinPlate, TwinProof } from './TwinBoard';
import { TwinCaseRack, type UsedLocation } from './TwinCaseRack';
import { TwinVerdict } from './TwinVerdict';
import '../twin.css';

type GapTarget = { windowId: string; gapId: string };
type ActivePreset = 'decoy' | 'middleFix' | 'reference' | 'solved' | 'custom' | 'empty' | 'archive';

function cloneLayout(layout: TwinLayout): TwinLayout {
  return JSON.parse(JSON.stringify(layout)) as TwinLayout;
}

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  } catch {
    return iso;
  }
}

export function TwinWorkshop({ onExit }: { onExit: () => void }) {
  const [layout, setLayout] = useState<TwinLayout>(() => cloneLayout(twinCase.scenarios[0].layout));
  const [selectedGap, setSelectedGap] = useState<GapTarget | null>(null);
  const [armedPiece, setArmedPiece] = useState<string | null>(null);
  const [printed, setPrinted] = useState(false);
  const [activePreset, setActivePreset] = useState<ActivePreset>('decoy');
  const [archive, setArchive] = useState<TwinConfirmation[]>(() => readTwinArchive());
  const [toast, setToast] = useState<string | null>(null);

  const diagnosis = useMemo(() => diagnoseLayout(twinCase, layout), [layout]);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(current => (current === message ? null : current)), 3600);
  }

  function loadPreset(id: 'decoy' | 'middleFix' | 'reference') {
    const scenario = twinCase.scenarios.find(item => item.id === id);
    if (!scenario) return;
    setLayout(cloneLayout(scenario.layout));
    setActivePreset(id);
    setSelectedGap(null);
    setArmedPiece(null);
    setPrinted(false);
  }

  function choosePiece(pieceId: string, location?: UsedLocation) {
    if (location) {
      setSelectedGap({ windowId: location.windowId, gapId: location.gapId });
      setArmedPiece(null);
      return;
    }
    setArmedPiece(current => (current === pieceId ? null : pieceId));
    setSelectedGap(null);
  }

  function clickGap(windowId: string, gapId: string) {
    if (armedPiece) {
      const piece = twinCase.pieces.find(item => item.id === armedPiece);
      if (!piece) return;
      const low = piece.min ?? piece.width;
      const high = piece.max ?? piece.width;
      const defaultSpan = Math.min(Math.max(piece.width || low, low), high);
      setLayout(previous => {
        const next = cloneLayout(previous);
        const windowLayout = { ...(next.windows[windowId] ?? {}) };
        windowLayout[gapId] = { pieceId: piece.id, span: defaultSpan };
        next.windows[windowId] = windowLayout;
        return next;
      });
      setArmedPiece(null);
      setSelectedGap({ windowId, gapId });
      setPrinted(false);
      setActivePreset('custom');
      notify(`「${piece.note ?? piece.id}」已落入 ${windowId}·${gapId}，可用步进调跨度。`);
      return;
    }
    setSelectedGap(current =>
      current?.windowId === windowId && current.gapId === gapId ? null : { windowId, gapId },
    );
  }

  function changeSpan(delta: number) {
    if (!selectedGap) return;
    const { windowId, gapId } = selectedGap;
    setLayout(previous => {
      const next = cloneLayout(previous);
      const windowLayout = { ...(next.windows[windowId] ?? {}) };
      const current = windowLayout[gapId];
      if (!current) return previous;
      const piece = twinCase.pieces.find(item => item.id === current.pieceId);
      const low = piece?.min ?? 1;
      const high = piece?.max ?? current.span;
      const span = Math.min(high, Math.max(low, current.span + delta));
      windowLayout[gapId] = { ...current, span };
      next.windows[windowId] = windowLayout;
      return next;
    });
    setPrinted(false);
    setActivePreset('custom');
  }

  function removeGapPlacement() {
    if (!selectedGap) return;
    const { windowId, gapId } = selectedGap;
    setLayout(previous => {
      const next = cloneLayout(previous);
      const windowLayout = { ...(next.windows[windowId] ?? {}) };
      delete windowLayout[gapId];
      next.windows[windowId] = windowLayout;
      return next;
    });
    setSelectedGap(null);
    setPrinted(false);
    setActivePreset('custom');
  }

  function resetBoardState() {
    setLayout({ windows: { A: {}, B: {} }, pin: null });
    setSelectedGap(null);
    setArmedPiece(null);
    setPrinted(false);
    setActivePreset('empty');
  }

  function clearBoard() {
    resetBoardState();
    notify('版面已拆空：弹性家具全部回到字箱匣位。');
  }

  function runSolve() {
    const pin: PinChoice | null = layout.pin ?? twinCase.canonicalPin;
    const result = solveTwin(twinCase, { pin });
    if (result.status === 'solved' && result.layout) {
      setLayout(cloneLayout(result.layout));
      setActivePreset('solved');
      setSelectedGap(null);
      setArmedPiece(null);
      setPrinted(true);
      notify(pin
        ? `依钉位「${pin.label}」排算完成：两版锁紧、LA/LB 接通（候选 ${result.explored ?? 0}）。`
        : `无钉纯排算完成：两版锁紧、双舌接通（候选 ${result.explored ?? 0}）。`);
    } else {
      notify('排算无解：' + (result.reason ?? '请用验断定位断笔或实体占用。'));
    }
  }

  function pinPivotAtCurrent() {
    const window = twinCase.windows[0];
    const geometry = computeWindowGeometry(twinCase, window, layout.windows[window.id]);
    const atX = geometry.contentStart.B_KM;
    setLayout(previous => {
      const next = cloneLayout(previous);
      next.pin = {
        windowId: 'A',
        pieceId: 'B_KM',
        atX,
        label: `钉住「开门」枢块于纸面第 ${atX} 列`,
      };
      return next;
    });
    setActivePreset('custom');
    notify(`已在第 ${atX} 列钉住「开门」；再点「按钉位排算」即算剩余空间。`);
  }

  function confirmAndReturn() {
    if (!diagnosis.ok) {
      notify('机关未通，不能确认归还：右侧验断已定位断笔或实体占用。');
      return;
    }
    const record: TwinConfirmation = {
      at: new Date().toISOString(),
      instanceId: twinCase.id,
      layout: cloneLayout(layout),
      summary: '两版锁紧 · LA/LB 锁舌接通',
    };
    setArchive(writeTwinConfirmation(record));
    resetBoardState();
    notify('确认入藏：两版已锁紧、双舌接通；连体块随版心，弹性家具已按实物归还字箱。');
  }

  function loadRecord(record: TwinConfirmation) {
    setLayout(cloneLayout(record.layout));
    setActivePreset('archive');
    setSelectedGap(null);
    setArmedPiece(null);
    setPrinted(true);
    notify('已调出馆藏确认样张。');
  }

  const selectedInfo = useMemo(() => {
    if (!selectedGap) return null;
    const window = twinCase.windows.find(item => item.id === selectedGap.windowId);
    if (!window) return null;
    const placement = layout.windows[selectedGap.windowId]?.[selectedGap.gapId];
    const piece = placement ? twinCase.pieces.find(item => item.id === placement.pieceId) : undefined;
    const lockHint = window.locks
      .map(lock => {
        const check = diagnosis.locks.find(item => item.lock.id === lock.id);
        return check?.jointGapId === selectedGap.gapId ? { lock, requiredSpan: check.requiredSpan } : null;
      })
      .find(Boolean);
    return { window, placement, piece, lockHint: lockHint ?? null, bearing: selectedGap.gapId === window.bearingGapId };
  }, [selectedGap, layout, diagnosis.locks]);

  const activeScenario = twinCase.scenarios.find(item => item.id === activePreset);
  const ribbonChars = twinCase.sentence.split('');
  const splitAt = twinCase.windows[0].sentencePart.length;

  return (
    <div className="twin-workshop">
      <header className="twin-hero">
        <button type="button" className="twin-back" onClick={onExit}><ArrowLeft size={16} /> 回到三关印坊</button>
        <div className="twin-hero-text">
          <p className="twin-kicker">新开工位 · 两扇异宽窗条</p>
          <h1>{twinCase.title}</h1>
          <p className="twin-brief">{twinCase.brief}</p>
        </div>
      </header>

      <div className="twin-ribbon" aria-label={`长句：${twinCase.sentence}`}>
        <span className="ribbon-label">长句</span>
        {ribbonChars.map((ch, index) => (
          <b key={index} className={index < splitAt ? 'ribbon-a' : 'ribbon-b'}>{ch}</b>
        ))}
        <span className="ribbon-split">
          窗一「{twinCase.windows[0].sentencePart}」（宽 {twinCase.windows[0].width}） ‖ 窗二「{twinCase.windows[1].sentencePart}」（宽 {twinCase.windows[1].width}）
        </span>
      </div>

      <div className="twin-grid">
        <aside className="twin-col-left">
          <section className="panel twin-controls-panel">
            <div className="panel-head"><h2><Wand2 size={17} /> 工位调度</h2><span>先看错版，再钉枢排算</span></div>
            <div className="scenario-buttons">
              {twinCase.scenarios.map(scenario => (
                <button
                  key={scenario.id}
                  type="button"
                  className={activePreset === scenario.id ? 'active' : ''}
                  onClick={() => loadPreset(scenario.id)}
                >
                  <strong>{scenario.label}</strong>
                  <small>{scenario.tag}</small>
                </button>
              ))}
            </div>
            <div className="solve-actions">
              <button type="button" className="primary" onClick={runSolve}>
                <Wand2 size={16} /> 钉枢排算 · 计算剩余空间
              </button>
              <button type="button" onClick={pinPivotAtCurrent}>
                <Pin size={15} /> 在当前位置钉住「开门」
              </button>
              <button type="button" onClick={clearBoard}>
                <Trash2 size={15} /> 拆版 · 家具归还字箱
              </button>
            </div>
            <p className="note scenario-note">
              {activeScenario?.description ?? (
                activePreset === 'solved'
                  ? '求解器首解与核验参考答案逐格一致：枢钉锁定第 13 列，余段一次排定。'
                  : activePreset === 'archive'
                    ? '正在查看馆藏中确认过的排法。'
                    : '手动排法：点家具卡片再点缺口；选中缺口后可用步进调整弹性跨度或移出。')}
            </p>
          </section>

          <TwinCaseRack instance={twinCase} layout={layout} armedPieceId={armedPiece} onChoose={choosePiece} />

          <section className="panel twin-archive-panel">
            <div className="panel-head"><h2><PackageCheck size={17} /> 确认归还记录</h2><span>{archive.length} 份</span></div>
            {archive.length === 0 ? (
              <p className="note">验印通过并「确认锁紧 · 实物归还」后，这里留下已入藏的排法。</p>
            ) : (
              <ul className="archive-list">
                {archive.slice(0, 5).map((record, index) => (
                  <li key={record.at + index}>
                    <button type="button" onClick={() => loadRecord(record)}>
                      <strong>{record.summary}</strong>
                      <small>{formatTime(record.at)} · 点击调出样张</small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>

        <section className="twin-col-center">
          {twinCase.windows.map(window => (
            <TwinPlate
              key={window.id}
              instance={twinCase}
              window={window}
              layout={layout}
              selectedGapId={selectedGap && selectedGap.windowId === window.id ? selectedGap.gapId : null}
              armedPieceId={armedPiece}
              onGapClick={gapId => clickGap(window.id, gapId)}
            />
          ))}

          {selectedInfo ? (
            <section className="panel gap-inspector">
              <div className="inspector-head">
                <h3>缺口 {selectedInfo.window.id} · {selectedGap!.gapId}{selectedInfo.bearing ? '（承力边）' : ''}</h3>
                <span>{selectedInfo.piece ? selectedInfo.piece.note : '空缺口'}</span>
              </div>
              {selectedInfo.piece ? (
                <div className="inspector-controls">
                  <label>
                    弹性跨度
                    <div className="span-stepper">
                      <button type="button" aria-label="减小跨度" onClick={() => changeSpan(-1)}><Minus size={15} /></button>
                      <output>{selectedInfo.placement!.span}</output>
                      <button type="button" aria-label="增大跨度" onClick={() => changeSpan(1)}><Plus size={15} /></button>
                      <small>允许 {selectedInfo.piece.min}–{selectedInfo.piece.max} 列</small>
                    </div>
                  </label>
                  {selectedInfo.lockHint && (
                    <p className="lock-hint">
                      锁舌 {selectedInfo.lockHint.lock.id} 接通要求此缺口跨度 = <b>{selectedInfo.lockHint.requiredSpan}</b> 列
                      {selectedInfo.placement!.span === selectedInfo.lockHint.requiredSpan ? '（当前已合）' : '（当前不合）'}
                    </p>
                  )}
                  <button type="button" className="return-gap" onClick={removeGapPlacement}>
                    <Trash2 size={14} /> 移出此件 · 回箱
                  </button>
                </div>
              ) : (
                <p className="note">从左侧字箱点一件弹性家具，再点这个缺口即可整段落入。</p>
              )}
            </section>
          ) : (
            <section className="panel gap-inspector hint-only">
              <p className="note">点任一缺口可查看/调整家具跨度；两条朱砂锁舌在右侧试印纸上按真实方向验通断。</p>
            </section>
          )}
        </section>

        <aside className="twin-col-right">
          <TwinProof instance={twinCase} layout={layout} stamped={printed} />
          <div className="print-actions">
            <button type="button" className="primary" onClick={() => setPrinted(true)}>
              <Play size={15} /> 试印验机关
            </button>
            <button type="button" onClick={confirmAndReturn} disabled={!diagnosis.ok}>
              <CheckCheck size={15} /> 确认锁紧 · 实物归还
            </button>
          </div>
          <TwinVerdict diagnosis={diagnosis} printed={printed} />
        </aside>
      </div>

      {toast && <div className="twin-toast" role="status">{toast}</div>}
    </div>
  );
}
