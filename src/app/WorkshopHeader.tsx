import { BadgeCheck, DoorOpen, Moon, LockKeyhole, Printer } from 'lucide-react';
import type { Chapter } from '../shared/document';

const chapterIcons = { rain: DoorOpen, moon: Moon, river: LockKeyhole };

export function WorkshopHeader({ chapter, index, finished }: { chapter: Chapter; index: number; finished: boolean }) {
  const Icon = chapterIcons[chapter.id as keyof typeof chapterIcons];
  return <>
    <header className="masthead">
      <div className="wordmark"><Printer size={20} aria-hidden="true" /><strong>字印局</strong></div>
      <div className="mast-right"><span>活字排版机关</span></div>
    </header>
    <section className="chapter">
      <div className="identity">
        <p><span className="folio">{(index + 1).toString().padStart(2, '0')}</span> <span>{chapter.place}</span></p>
        <h1>{chapter.title}</h1>
      </div>
      <div className="chapter-detail">
        <div className="chapter-medallion" aria-hidden="true"><Icon size={29} strokeWidth={1.2} /></div>
        <p>{finished ? <><BadgeCheck size={16} /> 机关已开</> : '以纸面实印解开门闩'}</p>
      </div>
    </section>
  </>;
}
