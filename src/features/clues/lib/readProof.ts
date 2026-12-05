import type { Chapter, Impression } from '../../../shared/document';

export type Reading = { passed: boolean; message: string };

export function readProof(chapter: Chapter, sheet: Impression): Reading {
  if (sheet.grade !== 'clear') return {
    passed: false,
    message: sheet.grade === 'faint' ? '墨迹太浅。提高印压力度后再压一次。' : '墨从笔画边缘洇开了。调低压力后再试。',
  };
  const invalid = sheet.marks.findIndex(mark => !mark || mark.turn !== 0);
  if (invalid !== -1) {
    const mark = sheet.marks[invalid];
    return { passed: false, message: `纸上第 ${invalid + 1} 格${mark ? '字向不正，检查对应版位的方向。' : '留白，机关需要完整的四字印迹。'}` };
  }
  const phrase = sheet.marks.map(mark => mark?.glyph).join('');
  const mismatch = [...chapter.answer].findIndex((glyph, index) => phrase[index] !== glyph);
  if (mismatch !== -1) return { passed: false, message: `纸上第 ${mismatch + 1} 字和谜面不合。核对字块和纸面次序。` };
  return { passed: true, message: chapter.unlocked };
}
