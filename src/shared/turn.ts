import type { Turn } from './document';

const directions = ['朝上', '顺转 90°', '倒置', '逆转 90°'];

export const describeTurn = (turn: Turn) => directions[turn];

export const turnDegrees = (turn: Turn) => turn * 90;

export function asTurn(value: number): Turn {
  return (((value % 4) + 4) % 4) as Turn;
}
