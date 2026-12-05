/**
 * 双窗长句工位 · 机关核验脚本（不依赖浏览器）
 * 运行：npm run verify:twin （由 esbuild 打包后用 node 执行）
 *
 * 核验题面的每一条叙事断言：
 *  1. 两窗片段拼成长句，字序正确；
 *  2. 参考答案：两版锁紧、双舌接通、实物唯一、钉位成立；
 *  3. 错版方案：恰有两条断笔，错开量各为 2 列，无实体占用；
 *  4. 挪中段险局：锁舌虽对齐，但 A 失承力 + F_TIAO 跨窗争件（实体占用）；
 *  5. 求解器采用枢钉的首解与参考答案一致且可通过诊断；
 *  6. 不钉块纯排算也存在可行解（钉法是工单指定策略而非唯一活路）。
 */
import {
  twinCase,
  referenceLayout,
  diagnoseLayout,
  solveTwin,
  solveTwinFree,
  computeWindowGeometry,
  checkLock,
} from '../src/features/twin/index';
import type { PinChoice, TwinLayout } from '../src/features/twin/index';

let failures = 0;
function assert(cond: boolean, message: string) {
  if (cond) {
    console.log('  ✓ ' + message);
  } else {
    failures += 1;
    console.error('  ✗ ' + message);
  }
}

function layoutOfScenario(id: string): TwinLayout {
  const scenario = twinCase.scenarios.find(item => item.id === id);
  if (!scenario) throw new Error('missing scenario ' + id);
  return scenario.layout;
}

console.log('\n[1] 长句与字序');
const joinedParts = twinCase.windows.map(w => w.sentencePart).join('');
assert(joinedParts === twinCase.sentence, `两窗片段拼接 = 「${joinedParts}」`);
for (const window of twinCase.windows) {
  const text = window.contentIds
    .map(id => twinCase.pieces.find(p => p.id === id)?.text ?? '')
    .join('');
  assert(text === window.sentencePart, `窗 ${window.id} 块面文字按序 = 「${text}」`);
  const geom = computeWindowGeometry(twinCase, window, referenceLayout.windows[window.id]);
  assert(geom.total === window.width, `参考答案窗 ${window.id} 总宽 ${geom.total} === ${window.width}`);
}

console.log('\n[2] 参考答案（钉枢正排）');
const refDiagnosis = diagnoseLayout(twinCase, referenceLayout);
assert(refDiagnosis.ok, '诊断无任何 issue：' + (refDiagnosis.issues.map(i => i.message).join('；') || '全通'));
for (const check of refDiagnosis.locks) {
  assert(
    check.satisfied && check.offset === 0,
    `锁舌 ${check.lock.id} 接通（xa=${check.xa}, xb=${check.xb}, 要求缺口跨度=${check.requiredSpan}）`,
  );
}
const refFids = Object.values(referenceLayout.windows).flatMap(w => Object.values(w).map(p => p.pieceId));
assert(new Set(refFids).size === refFids.length, '参考答案中每件家具实物只用一次');
const pinWindow = twinCase.windows.find(w => w.id === referenceLayout.pin?.windowId)!;
const pinGeom = computeWindowGeometry(twinCase, pinWindow, referenceLayout.windows[pinWindow.id]);
assert(
  pinGeom.contentStart[referenceLayout.pin!.pieceId] === referenceLayout.pin!.atX,
  `枢钉坐标成立：${referenceLayout.pin!.pieceId} @ ${pinGeom.contentStart[referenceLayout.pin!.pieceId]}`,
);
for (const window of twinCase.windows) {
  const bearing = referenceLayout.windows[window.id][window.bearingGapId];
  const piece = twinCase.pieces.find(p => p.id === bearing.pieceId)!;
  assert(piece.role === 'support', `窗 ${window.id} 承力边 ${window.bearingGapId} 由 ${piece.id}（${piece.role}）守住`);
}

console.log('\n[3] 错版方案（题面某方案）= 恰两条断笔、各错开 2 列');
const decoy = layoutOfScenario('decoy');
const decoyDiagnosis = diagnoseLayout(twinCase, decoy);
const strokes = decoyDiagnosis.issues.filter(i => i.category === 'stroke-break');
const occupancy = decoyDiagnosis.issues.filter(i => i.category === 'occupancy');
assert(strokes.length === 2, `断笔 issue 数 = 2（实际 ${strokes.length}）`);
assert(occupancy.length === 0, `无实体占用 issue（实际 ${occupancy.length}）`);
for (const lockCheck of decoyDiagnosis.locks) {
  assert(!lockCheck.satisfied && Math.abs(lockCheck.offset) === 2,
    `锁舌 ${lockCheck.lock.id} 未接通且错开 ${lockCheck.offset} 列`);
}

console.log('\n[4] 挪中段险局 = 舌对齐，但失承力 + 争同一件（实体占用）');
const trap = layoutOfScenario('middleFix');
const trapDiagnosis = diagnoseLayout(twinCase, trap);
const trapStrokes = trapDiagnosis.issues.filter(i => i.category === 'stroke-break');
const supportIssue = trapDiagnosis.issues.find(i => i.code === 'support-missing' && i.windowId === 'A');
const dupIssue = trapDiagnosis.issues.find(i => i.code === 'duplicate-piece' && i.pieceId === 'F_TIAO');
assert(trapStrokes.length === 0, '险局中两条锁舌都已对齐（无断笔）');
assert(Boolean(supportIssue), '定位到 A 窗承力边失去承力家具（support-missing）');
assert(Boolean(dupIssue), '定位到 F_TIAO 被 A、B 两窗重复占用（duplicate-piece）');
for (const check of trapDiagnosis.locks) {
  assert(check.satisfied, `险局锁舌 ${check.lock.id} 确实接通（offset=${check.offset}）`);
}

console.log('\n[5] 求解器 + 枢钉策略的首解');
const solved = solveTwin(twinCase);
assert(solved.status === 'solved', 'solveTwin(canonicalPin) 返回 solved' + (solved.status === 'unsolvable' ? '：' + solved.reason : ''));
if (solved.status === 'solved' && solved.layout) {
  const solvedDiagnosis = diagnoseLayout(twinCase, solved.layout);
  assert(solvedDiagnosis.ok, '求解首解通过完整诊断');
  const sameA = JSON.stringify(solved.layout.windows.A) === JSON.stringify(referenceLayout.windows.A);
  const sameB = JSON.stringify(solved.layout.windows.B) === JSON.stringify(referenceLayout.windows.B);
  assert(sameA && sameB, '确定性首解与人工核验的参考答案逐格一致（A=' + sameA + ', B=' + sameB + '）');
  console.log('\n--- 求解排法（纸面阅读顺序）---');
  for (const window of twinCase.windows) {
    console.log(`窗 ${window.id}（${window.name}，宽 ${window.width}）`);
    for (const gapId of window.gapIds) {
      const p = solved.layout.windows[window.id][gapId];
      const piece = twinCase.pieces.find(x => x.id === p.pieceId)!;
      console.log(`  ${gapId.padEnd(7)} <- ${p.pieceId.padEnd(7)} 跨度 ${String(p.span).padStart(2)}  [${piece.role ?? piece.kind}] ${piece.note ?? piece.text ?? ''}`);
    }
  }
}

console.log('\n[6] 不钉块纯排算');
const free = solveTwinFree(twinCase);
assert(free.status === 'solved', '无钉纯排算也存在可行联合解');
if (free.status === 'solved' && free.layout) {
  assert(diagnoseLayout(twinCase, free.layout).ok, '纯排算解同样通过诊断');
}

console.log('\n[7] 在错版当前位置钉住枢块（atX 随版面变化）后排算');
const decoyA = twinCase.windows[0];
const decoyGeom = computeWindowGeometry(twinCase, decoyA, decoy.windows.A);
const currentPinX = decoyGeom.contentStart.B_KM;
const currentPin: PinChoice = {
  windowId: 'A', pieceId: 'B_KM', atX: currentPinX, label: `当前位置钉 @${currentPinX}`,
};
const pinnedCurrent = solveTwin(twinCase, { pin: currentPin });
assert(pinnedCurrent.status === 'solved', `以错版当前钉位 @${currentPinX} 排算返回 solved`);
if (pinnedCurrent.status === 'solved' && pinnedCurrent.layout) {
  const d = diagnoseLayout(twinCase, pinnedCurrent.layout);
  assert(d.ok, '当前钉位排算解通过完整诊断（钉位是约束而非死答案）');
  const a = pinnedCurrent.layout.windows.A;
  assert(a['A.g1'].span === 3 && a['A.g2'].pieceId === 'F_AS', '新钉位下 LA 仍取跨度 3、A 承力边仍为 F_AS');
  console.log('  当前钉位解 A =', JSON.stringify(a));
}

console.log(`\n${failures === 0 ? 'ALL CHECKS PASSED' : failures + ' CHECK(S) FAILED'}`);
process.exit(failures === 0 ? 0 : 1);
