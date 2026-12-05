import type { Plate, Sort } from '../../../shared/document';

export function partitionCase(sorts: readonly Sort[], plate: Plate) {
  const slots = new Map(plate.flatMap((placement, index) =>
    placement ? [[placement.sortId, index] as const] : [],
  ));
  return sorts.map(sort => ({
    ...sort,
    slot: slots.get(sort.id),
  }));
}
