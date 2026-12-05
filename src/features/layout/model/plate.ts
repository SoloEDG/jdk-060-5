import type { PlateCommand } from '../../../shared/commands';
import { slotCount, type Plate, type Sort } from '../../../shared/document';
import { rotateClockwise, validSlot } from '../lib/letterGeometry';

export function emptyPlate(): Plate {
  return Array.from({ length: slotCount }, () => null);
}

export function editPlate(plate: Plate, command: PlateCommand, sorts: readonly Sort[]): Plate {
  if (command.type === 'clear') return emptyPlate();
  if (command.type === 'swap') {
    if (!validSlot(command.from, plate.length) || !validSlot(command.to, plate.length)) return plate;
    const next = [...plate];
    [next[command.from], next[command.to]] = [next[command.to], next[command.from]];
    return next;
  }
  const slot = command.slot;
  if (!validSlot(slot, plate.length)) return plate;
  const next = [...plate];
  const item = plate[slot];

  if (command.type === 'place') {
    if (item || plate.some(entry => entry?.sortId === command.sortId)
      || !sorts.some(sort => sort.id === command.sortId)) return plate;
    next[slot] = { sortId: command.sortId, turn: 0 };
  } else if (command.type === 'rotate' && item) {
    next[slot] = { ...item, turn: rotateClockwise(item.turn) };
  } else if (command.type === 'return') {
    next[slot] = null;
  }
  return next;
}
