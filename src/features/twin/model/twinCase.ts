import type { TwinInstance, TwinLayout } from './twin';

/** 已用 scripts/verify-twin.ts 穷举校验的参考答案排法（与求解器首解一致） */
export const referenceLayout: TwinLayout = {
  pin: {
    windowId: 'A',
    pieceId: 'B_KM',
    atX: 13,
    label: '枢钉 ·「开门」@第 13 列',
  },
  windows: {
    A: {
      'A.g0': { pieceId: 'F_AL', span: 5 },
      'A.g1': { pieceId: 'F_LA', span: 3 },
      'A.g2': { pieceId: 'F_AS', span: 8 },
    },
    B: {
      'B.h0': { pieceId: 'F_BL', span: 1 },
      'B.h1': { pieceId: 'F_BM', span: 1 },
      'B.h2': { pieceId: 'F_BN', span: 1 },
      'B.h3': { pieceId: 'F_LB', span: 2 },
      'B.h4': { pieceId: 'F_BS', span: 3 },
    },
  },
};

/**
 * 双窗长句工位 · 局数据（jdk-060 第五号工位）
 *
 * 长句：雨落开门见月照山河（串起旧三关「雨落开门 / 门开见月 / 月照山河」）。
 *  - 宽窗 A（内宽 26 分）承「雨落开门」：固定连体词组「雨落」+ 可钉枢块「开门」。
 *  - 窄窗 B（内宽 22 分）承「见月照山河」：独体 见(3)/月(2)/照(4) 宽度各异，
 *    末尾是固定连体词组「山河」。
 *  - 锁舌两条：LA 在「雨落—开门」之间，接通要求 A.g1 家具跨度恰为 3；
 *    LB 在「照—山河」之间，接通要求 B.h3 家具跨度恰为 2。
 *  - 每件家具是唯一实物，跨两窗不得重用；两窗承力边（A.g2 / B.h4）
 *    必须各放一件 support 家具，印版才锁紧。
 *  - F_TIAO「万能弹承条」是那条诱人的同一件：错版把它塞进 A 的锁舌缺口
 *    （跨度 5，LA 错开 2 列）；挪中段险局又让 A、B 同时 claim 它。
 */
export const twinCase: TwinInstance = {
  id: 'twin-long-sentence-01',
  title: '双窗长句 · 雨落山河',
  sentence: '雨落开门见月照山河',
  brief:
    '两扇异宽窗条排印一句长话。字箱里有宽度各异的独体、多字连体块和只能整段占用的弹性家具。' +
    '旧排法字序正确、两窗填满，却把两条锁舌笔画各错开两列；挪动中段虽能对齐，' +
    '却会抽走窗边承力家具，第二扇窗还可能来争同一件。钉住一枚枢块，再算剩余空间。',
  windows: [
    {
      id: 'A',
      name: '宽窗条 · 壹',
      width: 26,
      sentencePart: '雨落开门',
      contentIds: ['FX_YL', 'B_KM'],
      gapIds: ['A.g0', 'A.g1', 'A.g2'],
      bearingGapId: 'A.g2',
      fixedPhraseIds: ['FX_YL'],
      locks: [
        {
          id: 'LA',
          windowId: 'A',
          a: { pieceId: 'FX_YL', portId: 'YL.tongueR' },
          b: { pieceId: 'B_KM', portId: 'KM.grooveL' },
          label: '「雨落」右舌 ↔ 「开门」左槽',
        },
      ],
    },
    {
      id: 'B',
      name: '窄窗条 · 贰',
      width: 22,
      sentencePart: '见月照山河',
      contentIds: ['G_JIAN', 'G_YUE', 'G_ZHAO', 'FX_SH'],
      gapIds: ['B.h0', 'B.h1', 'B.h2', 'B.h3', 'B.h4'],
      bearingGapId: 'B.h4',
      fixedPhraseIds: ['FX_SH'],
      locks: [
        {
          id: 'LB',
          windowId: 'B',
          a: { pieceId: 'G_ZHAO', portId: 'ZHAO.tongueR' },
          b: { pieceId: 'FX_SH', portId: 'SH.grooveL' },
          label: '「照」右舌 ↔ 「山河」左槽',
        },
      ],
    },
  ],
  pieces: [
    // ---- 内容块：独体（宽度各异） ----
    { id: 'G_JIAN', kind: 'glyph', text: '见', width: 3, note: '独体 · 宽 3' },
    { id: 'G_YUE', kind: 'glyph', text: '月', width: 2, note: '独体 · 宽 2' },
    {
      id: 'G_ZHAO', kind: 'glyph', text: '照', width: 4, note: '独体 · 宽 4',
      ports: [{ id: 'ZHAO.tongueR', lane: 2, x: 7 }],
    },
    // ---- 内容块：多字连体块 ----
    {
      id: 'FX_YL', kind: 'ligature', text: '雨落', width: 5, note: '固定可读词组 · 连体块',
      ports: [{ id: 'YL.tongueR', lane: 1, x: 9 }],
    },
    {
      id: 'B_KM', kind: 'ligature', text: '开门', width: 5, note: '枢块 · 连体（可钉）',
      ports: [{ id: 'KM.grooveL', lane: 1, x: 1 }],
    },
    {
      id: 'FX_SH', kind: 'ligature', text: '山河', width: 5, note: '固定可读词组 · 连体块',
      ports: [{ id: 'SH.grooveL', lane: 2, x: 1 }],
    },
    // ---- 弹性家具（实物唯一；搜索顺序即此数组顺序） ----
    { id: 'F_AL', kind: 'furniture', width: 3, min: 3, max: 6, role: 'spacer', note: '左缘大空条 · 甲（弹 3–6）' },
    { id: 'F_LA', kind: 'furniture', width: 3, min: 2, max: 8, role: 'spacer', note: '锁舌弹条 · 甲（弹 2–8）' },
    { id: 'F_AS', kind: 'furniture', width: 6, min: 6, max: 10, role: 'support', note: '承力家具 · 甲（弹 6–10）' },
    { id: 'F_BL', kind: 'furniture', width: 1, min: 1, max: 2, role: 'spacer', note: '细空条 · 乙一（弹 1–2）' },
    { id: 'F_BM', kind: 'furniture', width: 1, min: 1, max: 2, role: 'spacer', note: '细空条 · 乙二（弹 1–2）' },
    { id: 'F_BN', kind: 'furniture', width: 1, min: 1, max: 2, role: 'spacer', note: '细空条 · 乙三（弹 1–2）' },
    { id: 'F_LB', kind: 'furniture', width: 2, min: 1, max: 5, role: 'spacer', note: '锁舌弹条 · 乙（弹 1–5）' },
    { id: 'F_BS', kind: 'furniture', width: 1, min: 1, max: 3, role: 'support', note: '承力家具 · 乙（弹 1–3）' },
    { id: 'F_TIAO', kind: 'furniture', width: 2, min: 2, max: 9, role: 'support', note: '万能弹承条（弹 2–9 · 仅此一件宽域）' },
  ],
  pinOptions: [
    {
      windowId: 'A',
      pieceId: 'B_KM',
      atX: 13,
      label: '钉住「开门」连体枢块于纸面第 13 列，再算两窗余段',
    },
  ],
  canonicalPin: {
    windowId: 'A',
    pieceId: 'B_KM',
    atX: 13,
    label: '枢钉 ·「开门」@第 13 列',
  },
  reference: referenceLayout,
  scenarios: [
    {
      id: 'decoy',
      label: '错版方案（题面某方案）',
      tag: '字序对 · 填满 · 两舌错开',
      description:
        '字序正确且两窗填满，两条锁舌各错开两列：A.g1 误用万能弹承条撑到 5（应 3），' +
        'B.h3 撑到 4（应 2）。承力边尚在，问题是断笔。',
      layout: {
        windows: {
          A: {
            'A.g0': { pieceId: 'F_AL', span: 4 },
            'A.g1': { pieceId: 'F_TIAO', span: 5 },
            'A.g2': { pieceId: 'F_AS', span: 7 },
          },
          B: {
            'B.h0': { pieceId: 'F_BL', span: 1 },
            'B.h1': { pieceId: 'F_BM', span: 1 },
            'B.h2': { pieceId: 'F_BN', span: 1 },
            'B.h3': { pieceId: 'F_LB', span: 4 },
            'B.h4': { pieceId: 'F_BS', span: 1 },
          },
        },
      },
    },
    {
      id: 'middleFix',
      label: '挪中段险局',
      tag: '舌已对齐 · 失承力 · 争同一件',
      description:
        '把中段跨度改到锁舌要求值，两条笔画都接上了：但 A 的承力边缺口被普通空条 F_LA 占去，' +
        '印版失去承力家具；同时 A 中段与 B 承力边都要同一件 F_TIAO——实物只有一件，实体占用冲突。',
      layout: {
        windows: {
          A: {
            'A.g0': { pieceId: 'F_AL', span: 5 },
            'A.g1': { pieceId: 'F_TIAO', span: 3 },
            'A.g2': { pieceId: 'F_LA', span: 8 },
          },
          B: {
            'B.h0': { pieceId: 'F_BL', span: 1 },
            'B.h1': { pieceId: 'F_BM', span: 1 },
            'B.h2': { pieceId: 'F_BN', span: 1 },
            'B.h3': { pieceId: 'F_LB', span: 2 },
            'B.h4': { pieceId: 'F_TIAO', span: 3 },
          },
        },
      },
    },
    {
      id: 'reference',
      label: '钉枢正排（参考答案）',
      tag: '一钉定枢 · 两版锁紧 · 双舌接通',
      description:
        '先把「开门」连体枢块钉在纸面第 13 列：A 窗余段被钉位锁定，g0=5、g1=3、g2=8，' +
        '专用锁舌弹条归位、承力家具守住窗边；B 窗按余宽排算，两件承力家具各守其边，' +
        'F_TIAO 留匣不争。两窗总宽分毫不差，LA/LB 坐标与笔画层全部重合。',
      layout: referenceLayout,
    },
  ],
};

export function getPiece(instance: TwinInstance, pieceId: string) {
  return instance.pieces.find(piece => piece.id === pieceId);
}

export const furniturePieces = (instance: TwinInstance) =>
  instance.pieces.filter(piece => piece.kind === 'furniture');

export const contentPieces = (instance: TwinInstance) =>
  instance.pieces.filter(piece => piece.kind !== 'furniture');
