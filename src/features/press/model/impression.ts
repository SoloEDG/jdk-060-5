import { asTurn } from '../../../shared/turn';
import type { Impression, Ink, Plate, Sort } from '../../../shared/document';
import { classifyPressure } from '../lib/contact';

export function pullImpression(plate: Plate, sorts: readonly Sort[], pressure: number, ink: Ink): Impression {
  const marks = Array.from(plate).reverse().map((placement, index) => {
    if (!placement) return null;
    const sort = sorts.find(item => item.id === placement.sortId);
    if (!sort) return null;
    return {
      glyph: sort.glyph,
      sortId: sort.id,
      turn: asTurn(-placement.turn),
      sourceSlot: plate.length - index - 1,
    };
  });
  return { marks, pressure, ink, grade: classifyPressure(pressure) };
}
