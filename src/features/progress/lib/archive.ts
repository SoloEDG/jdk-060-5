import type { Impression, Milestone } from '../../../shared/document';

const storageKey = 'typepress-jdk060.proofs.v1';

function isSheet(value: unknown): value is Impression {
  if (!value || typeof value !== 'object') return false;
  const sheet = value as Partial<Impression>;
  return sheet.grade === 'clear' && ['carbon', 'cinnabar'].includes(sheet.ink ?? '')
    && typeof sheet.pressure === 'number' && Array.isArray(sheet.marks) && sheet.marks.length === 4
    && sheet.marks.every(mark => mark && typeof mark.glyph === 'string' && mark.turn === 0
      && typeof mark.sortId === 'string' && Number.isInteger(mark.sourceSlot));
}

export function readArchive(): Milestone[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(parsed) ? parsed.filter((item): item is Milestone =>
      typeof item?.chapterId === 'string' && isSheet(item.sheet),
    ) : [];
  } catch {
    return [];
  }
}

export function writeArchive(items: readonly Milestone[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(items));
  } catch {
    return false;
  }
  return true;
}
