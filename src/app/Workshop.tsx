import { useEffect, useReducer, useState } from 'react';
import { AppWindow, LayoutGrid } from 'lucide-react';
import { CluePanel, chapters } from '../features/clues';
import { SortCase, getSort, sorts } from '../features/inventory';
import { PlatePanel } from '../features/layout';
import { PressPanel } from '../features/press';
import { ProgressTrack, writeArchive } from '../features/progress';
import { TwinWorkshop } from '../features/twin/ui/TwinWorkshop';
import type { PlateCommand, PressCommand } from '../shared/commands';
import { WorkshopHeader } from './WorkshopHeader';
import { routeAction, startSession } from './session';

export function Workshop() {
  const [mode, setMode] = useState<'classic' | 'twin'>('classic');
  const [state, dispatch] = useReducer(routeAction, undefined, startSession);
  const [slot, selectSlot] = useState(0);
  const [sort, selectSort] = useState<string | null>(null);
  const [archived, setArchived] = useState<string | null>(null);
  const chapter = chapters[state.chapter];
  const archiveSheet = state.milestones.find(item => item.chapterId === archived)?.sheet;
  const finished = state.milestones.some(item => item.chapterId === chapter.id);
  const full = state.milestones.length === chapters.length;

  useEffect(() => { writeArchive(state.milestones); }, [state.milestones]);

  function routePlate(command: PlateCommand) {
    setArchived(null);
    if (command.type === 'swap') selectSlot(command.to);
    if (command.type === 'clear') selectSort(null);
    dispatch({ type: 'plate', command });
  }

  function chooseSlot(index: number) {
    selectSlot(index);
    if (sort && !state.plate[index]) {
      routePlate({ type: 'place', sortId: sort, slot: index });
      selectSort(null);
    }
  }

  function routePress(command: PressCommand) {
    setArchived(null);
    dispatch({ type: 'press', command });
  }

  function enter(index: number) {
    if (index === state.chapter) return;
    selectSlot(0);
    selectSort(null);
    setArchived(null);
    dispatch({ type: 'enter', index });
  }

  if (mode === 'twin') {
    return <TwinWorkshop onExit={() => setMode('classic')} />;
  }

  return <main className="workshop">
    <nav className="station-tabs" aria-label="工位切换">
      <button type="button" className="station-tab active" aria-current="page">
        <LayoutGrid size={15} /> 三关印坊 · 四字谜句
      </button>
      <button type="button" className="station-tab" onClick={() => setMode('twin')}>
        <AppWindow size={15} /> 双窗长句工位 · 异宽两版
      </button>
    </nav>
    <WorkshopHeader chapter={chapter} index={state.chapter} finished={finished} />
    <div className="workbench">
      <aside className="column">
        <CluePanel chapter={chapter} />
        <SortCase plate={state.plate} selected={sort} choose={id => selectSort(sort === id ? null : id)} />
      </aside>
      <div className="column central">
        <PlatePanel plate={state.plate} sorts={sorts} activeSlot={slot} chooseSlot={chooseSlot} command={routePlate} holding={sort !== null} />
        <div className={'receipt ' + (state.result?.passed ? 'passed' : 'neutral')} role="status">
          <strong>{full ? '册匣已解' : state.result?.passed ? '验印通过' : '印坊提示'}</strong>
          <span>{state.result?.message ?? (full ? '三张过关样张已入藏。' : sort ? `已取「${getSort(sort)?.glyph}」，点版面空格放入。` : '每次拉杆都会留下独立样张。依据纸面判断谜句。')}</span>
        </div>
        <ProgressTrack chapters={chapters} milestones={state.milestones} active={state.chapter} enter={enter} viewSheet={setArchived} reviewing={archived} blocked={state.plate.some(Boolean)} />
      </div>
      <PressPanel pressure={state.pressure} ink={state.ink} sheet={archiveSheet ?? state.sheet}
        command={routePress} canPrint={state.plate.some(Boolean)} stale={state.stale && !archiveSheet} viewingArchive={Boolean(archiveSheet)} />
    </div>
  </main>;
}
