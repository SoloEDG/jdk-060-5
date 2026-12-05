import type { Sort } from '../../../shared/document';

const drawers = [
  ['雨', '门', '开', '见', '月', '河'],
  ['落', '照', '山', '风', '日', '石'],
];

export const sorts: readonly Sort[] = drawers.flat().map((glyph, i) => ({
  id: 'sort-' + (i + 1),
  glyph,
}));

export function getSort(id: string) {
  return sorts.find(sort => sort.id === id);
}
