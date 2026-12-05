import type { Impression, Ink } from '../../../shared/document';

export const workingPressure = { min: 42, max: 78 };

export function classifyPressure(pressure: number): Impression['grade'] {
  if (pressure < workingPressure.min) return 'faint';
  if (pressure > workingPressure.max) return 'spread';
  return 'clear';
}

export function inkColor(ink: Ink) {
  return ink === 'carbon' ? '#28262d' : '#9c2e20';
}
