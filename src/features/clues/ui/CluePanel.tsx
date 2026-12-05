import { BookOpen, CloudRain, Waves, Mountain, Moon, DoorOpen, Eye, Lightbulb, ArrowDown } from 'lucide-react';
import type { Chapter } from '../../../shared/document';

const iconSets = {
  rain: [CloudRain, ArrowDown, DoorOpen, DoorOpen],
  moon: [DoorOpen, DoorOpen, Eye, Moon],
  river: [Moon, Lightbulb, Mountain, Waves],
};

export function CluePanel({ chapter }: { chapter: Chapter }) {
  const icons = iconSets[chapter.id as keyof typeof iconSets];
  return <section className="panel clues">
    <div className="panel-head"><h2><BookOpen size={17} /> 谜面手札</h2><span>{chapter.place}</span></div>
    <ol className="clue-symbols">{chapter.symbols.map((symbol, index) => {
      const Icon = icons[index];
      return <li key={symbol}><Icon size={19} aria-hidden="true" /><span>{symbol}</span></li>;
    })}</ol>
    <p>{chapter.hint}</p>
  </section>;
}
