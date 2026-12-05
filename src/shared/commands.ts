import type { Ink } from './document';

export type PlateCommand =
  | { type: 'place'; sortId: string; slot: number }
  | { type: 'swap'; from: number; to: number }
  | { type: 'rotate'; slot: number }
  | { type: 'return'; slot: number }
  | { type: 'clear' };

export type PressCommand =
  | { type: 'pressure'; value: number }
  | { type: 'ink'; ink: Ink }
  | { type: 'print' }
  | { type: 'verify' };
