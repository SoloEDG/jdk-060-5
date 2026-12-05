import { AlertTriangle, CheckCircle2, PackageSearch, ScanLine } from 'lucide-react';
import type { Diagnosis } from '../model/twin';
import { groupIssues, verdictText } from '../lib/diagnose';

export function TwinVerdict({ diagnosis, printed }: { diagnosis: Diagnosis; printed: boolean }) {
  const { brokenStrokes, occupancy } = groupIssues(diagnosis);
  return (
    <section className={'panel twin-verdict ' + (diagnosis.ok ? 'is-pass' : 'is-fail')}>
      <div className="panel-head">
        <h2><ScanLine size={17} /> 机关验断</h2>
        <span>{printed ? '已试印' : '实时核验'}</span>
      </div>
      <p className="verdict-summary" role="status">
        {diagnosis.ok
          ? <><CheckCircle2 size={17} className="verdict-icon ok" />{verdictText(diagnosis)}</>
          : <><AlertTriangle size={17} className="verdict-icon bad" />{verdictText(diagnosis)}</>}
      </p>
      <ul className="lock-status-list">
        {diagnosis.locks.map(check => (
          <li key={check.lock.id} className={check.satisfied ? 'lock-ok' : 'lock-bad'}>
            {check.satisfied ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
            <span>{check.lock.label}</span>
            <small>{check.satisfied ? '同层同列 · 接通' : `错开 ${Math.abs(check.offset)} 列`}</small>
          </li>
        ))}
      </ul>
      {brokenStrokes.length > 0 && (
        <div className="issue-group stroke">
          <h3><AlertTriangle size={14} /> 断笔（笔画未连通）</h3>
          <ul>{brokenStrokes.map((issue, i) => <li key={issue.code + issue.lockId + i}>{issue.message}</li>)}</ul>
        </div>
      )}
      {occupancy.length > 0 && (
        <div className="issue-group occupancy">
          <h3><PackageSearch size={14} /> 实体占用（家具 / 承力 / 件数）</h3>
          <ul>{occupancy.map((issue, i) => <li key={issue.code + issue.gapId + issue.pieceId + i}>{issue.message}</li>)}</ul>
        </div>
      )}
      {diagnosis.ok && (
        <p className="verdict-hint">可按「确认锁紧 · 实物归还」入藏并把家具退回字箱。</p>
      )}
    </section>
  );
}
