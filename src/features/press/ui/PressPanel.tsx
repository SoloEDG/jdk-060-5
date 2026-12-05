import { Blend, Stamp } from 'lucide-react';
import type { PressCommand } from '../../../shared/commands';
import type { Impression, Ink } from '../../../shared/document';
import { workingPressure } from '../lib/contact';
import { Proof } from './Proof';

export function PressPanel({ pressure, ink, sheet, command, canPrint, stale, viewingArchive }: {
  pressure: number; ink: Ink; sheet: Impression | null; command: (command: PressCommand) => void;
  canPrint: boolean; stale: boolean; viewingArchive: boolean;
}) {
  return <section className="panel press">
    <div className="panel-head"><h2><Stamp size={18} /> 压印装置</h2><span>{viewingArchive ? '馆藏样张' : stale ? '待重新压印' : '手动压杆'}</span></div>
    <Proof sheet={sheet} />
    <div className="press-controls">
      <label htmlFor="pressure">印压力度 <output>{pressure}</output></label>
      <input id="pressure" type="range" min="0" max="100" value={pressure}
        onChange={event => command({ type: 'pressure', value: event.currentTarget.valueAsNumber })} />
      <div className="pressure-scale"><span>轻</span><span>清晰区 {workingPressure.min}–{workingPressure.max}</span><span>重</span></div>
      <div className="inks" aria-label="印墨">
        <Blend size={16} />
        <button type="button" aria-pressed={ink === 'carbon'} onClick={() => command({ type: 'ink', ink: 'carbon' })}>松烟墨</button>
        <button type="button" aria-pressed={ink === 'cinnabar'} onClick={() => command({ type: 'ink', ink: 'cinnabar' })}>朱砂墨</button>
      </div>
      <div className="press-actions">
        <button className="primary" type="button" disabled={!canPrint} onClick={() => command({ type: 'print' })}>拉杆压印</button>
        <button type="button" disabled={!sheet || stale || viewingArchive} onClick={() => command({ type: 'verify' })}>提交验印</button>
      </div>
    </div>
  </section>;
}
