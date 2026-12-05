import { Check, LockKeyhole, ScrollText } from 'lucide-react';
import type { Chapter, Milestone } from '../../../shared/document';
import { canEnter } from '../model/milestones';

export function ProgressTrack({ chapters, milestones, active, enter, viewSheet, reviewing, blocked }: {
  chapters: readonly Chapter[]; milestones: readonly Milestone[]; active: number;
  enter: (index: number) => void; viewSheet: (id: string | null) => void;
  reviewing: string | null; blocked: boolean;
}) {
  return <section className="panel progress">
    <div className="panel-head"><h2><ScrollText size={17} /> 机关进度</h2><span>{milestones.length} / {chapters.length} 已开启</span></div>
    <div className="route">{chapters.map((chapter, index) => {
      const finished = milestones.some(item => item.chapterId === chapter.id);
      const unlocked = canEnter(chapters, milestones, index);
      return <div className="stop" key={chapter.id}>
        <button type="button" disabled={!unlocked || (blocked && index !== active)} aria-current={index === active ? 'step' : undefined} onClick={() => enter(index)}>
          <span className="route-number">{(index + 1).toString().padStart(2, '0')}</span>
          <span><strong>{chapter.title}</strong><small>{chapter.place}</small></span>
          {finished ? <Check size={17} aria-label="已开启" /> : !unlocked ? <LockKeyhole size={16} aria-label="待开启" /> : null}
        </button>
        {finished && <button className="view-proof" type="button" aria-pressed={reviewing === chapter.id} onClick={() => viewSheet(reviewing === chapter.id ? null : chapter.id)}>
          {reviewing === chapter.id ? '回到试印纸' : '查看过关样张'}
        </button>}
      </div>;
    })}</div>
    {blocked && <p className="note">换关前先拆版，让字块回到字箱。</p>}
  </section>;
}
