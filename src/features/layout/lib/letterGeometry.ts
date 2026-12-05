import { asTurn } from '../../../shared/turn';

export function rotateClockwise(turn: number) {
  return asTurn(turn + 1);
}

export function validSlot(slot: number, length: number) {
  return Number.isInteger(slot) && slot >= 0 && slot < length;
}

export function slotLabel(index: number) {
  return '版位 ' + (index + 1).toString().padStart(2, '0');
}
