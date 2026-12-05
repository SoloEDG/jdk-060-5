import { chapters, readProof, type Reading } from '../features/clues';
import { sorts } from '../features/inventory';
import { editPlate, emptyPlate } from '../features/layout';
import { pullImpression } from '../features/press';
import { addMilestone, canEnter, initialChapter, readArchive } from '../features/progress';
import type { PlateCommand, PressCommand } from '../shared/commands';
import type { Impression, Ink, Milestone, Plate } from '../shared/document';

export type Session = {
  chapter: number;
  plate: Plate;
  pressure: number;
  ink: Ink;
  sheet: Impression | null;
  milestones: readonly Milestone[];
  stale: boolean;
  result: Reading | null;
};

export type Action =
  | { type: 'plate'; command: PlateCommand }
  | { type: 'press'; command: PressCommand }
  | { type: 'enter'; index: number };

export function startSession(): Session {
  const milestones = readArchive();
  const chapter = initialChapter(chapters, milestones);
  let plate = emptyPlate();
  if (chapter === 0) {
    plate = editPlate(plate, { type: 'place', sortId: 'sort-2', slot: 0 }, sorts);
    plate = editPlate(plate, { type: 'place', sortId: 'sort-3', slot: 1 }, sorts);
  }
  return { chapter, plate, pressure: 62, ink: 'carbon', sheet: null, milestones, stale: false, result: null };
}

export function routeAction(state: Session, action: Action): Session {
  if (action.type === 'enter') {
    if (action.index === state.chapter || state.plate.some(Boolean) || !canEnter(chapters, state.milestones, action.index)) return state;
    return { ...state, chapter: action.index, sheet: null, stale: false, result: null };
  }
  if (action.type === 'plate') {
    const plate = editPlate(state.plate, action.command, sorts);
    return plate === state.plate ? state : { ...state, plate, stale: Boolean(state.sheet), result: null };
  }
  const command = action.command;
  if (command.type === 'pressure') return { ...state, pressure: command.value, stale: Boolean(state.sheet), result: null };
  if (command.type === 'ink') return command.ink === state.ink ? state
    : { ...state, ink: command.ink, stale: Boolean(state.sheet), result: null };
  if (command.type === 'print') {
    if (!state.plate.some(Boolean)) return state;
    return { ...state, sheet: pullImpression(state.plate, sorts, state.pressure, state.ink), stale: false, result: null };
  }
  if (!state.sheet || state.stale) return state;
  const chapter = chapters[state.chapter];
  const result = readProof(chapter, state.sheet);
  const milestones = result.passed ? addMilestone(state.milestones, chapter.id, state.sheet) : state.milestones;
  return { ...state, result, milestones };
}
