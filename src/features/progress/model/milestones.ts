import type { Chapter, Impression, Milestone } from '../../../shared/document';

export function addMilestone(items: readonly Milestone[], chapterId: string, sheet: Impression) {
  if (items.some(item => item.chapterId === chapterId)) return items;
  return [...items, { chapterId, sheet }];
}

export function canEnter(chapters: readonly Chapter[], milestones: readonly Milestone[], index: number) {
  return Boolean(chapters[index]) && chapters.slice(0, index).every(chapter =>
    milestones.some(item => item.chapterId === chapter.id),
  );
}

export function initialChapter(chapters: readonly Chapter[], milestones: readonly Milestone[]) {
  const next = chapters.findIndex(chapter => !milestones.some(item => item.chapterId === chapter.id));
  return next === -1 ? chapters.length - 1 : next;
}
