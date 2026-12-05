import { Grid2X2 } from 'lucide-react';
import type { Plate } from '../../../shared/document';
import { partitionCase } from '../lib/availability';
import { sorts } from '../model/case';

export function SortCase({ plate, selected, choose }: {
  plate: Plate; selected: string | null; choose: (id: string) => void;
}) {
  const inventory = partitionCase(sorts, plate);
  const free = inventory.filter(sort => sort.slot === undefined).length;
  return <section className="panel bin">
    <div className="panel-head"><h2><Grid2X2 size={17} /> 活字字箱</h2><span>{free} / {sorts.length} 可用</span></div>
    <div className="drawer">{inventory.map(sort => <button
      key={sort.id}
      type="button"
      className="sort"
      aria-label={`取字「${sort.glyph}」`}
      aria-pressed={selected === sort.id}
      disabled={sort.slot !== undefined}
      onClick={() => choose(sort.id)}
    >
      <strong>{sort.glyph}</strong>
      <small>{sort.slot === undefined ? sort.id.slice(5).padStart(2, '0') : '在版'}</small>
    </button>)}</div>
    <p className="note">选字后点一个空格放入。拆版后，活字回到原来的匣位。</p>
  </section>;
}
