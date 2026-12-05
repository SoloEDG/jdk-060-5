// 双窗长句工位 · 领域模型
//
// 几何约定（纸面阅读方向，单位为“分”网格列，全部为整数）：
// 每条窗是一条固定内宽 W 的印框。窗内的内容块（独体 / 连体块）按长句
// 阅读顺序固定排列（字序是题面已保证的前提）；相邻内容块之间以及窗的
// 两端是若干“家具段”缺口（gap），每个缺口必须由一件实物家具整段占用，
// 弹性家具的跨度可在 [min, max] 内取整数。
//
// 锁舌：一件块右缘的伸出舌（port.x 可大于块宽）与相邻块左缘的槽口
// （port.x 为块内偏移）在纸面上坐标与笔画层（lane）同时重合时，锁舌接通。
// 对相邻内容块之间的家具缺口 g，接通条件化为 g.span = xu - xv - w_left。

export type Lane = 0 | 1 | 2 | 3;

export interface Port {
  id: string;
  /** 笔画层（自上而下 0..3），两层锁舌必须同层 */
  lane: Lane;
  /** 纸面局部坐标（相对所属块左缘；伸出舌可大于块宽） */
  x: number;
}

export type PieceKind = 'glyph' | 'ligature' | 'furniture';

export interface Piece {
  id: string;
  kind: PieceKind;
  /** 独体 / 连体块上的字面（连体块为多个字） */
  text?: string;
  /** 内容块固定宽度；家具的标称宽度 */
  width: number;
  /** 弹性家具的整段跨度范围（含端点，整数列） */
  min?: number;
  max?: number;
  /** 家具承力角色：support = 可在窗边承力的家具 */
  role?: 'spacer' | 'support';
  /** 锁舌端口 */
  ports?: Port[];
  /** 匣位说明 */
  note?: string;
}

export interface GapSpec {
  id: string;
  /** 承力边缺口：必须放 role=support 的家具，印版才能锁紧 */
  bearing?: boolean;
  /** 缺口用途说明（UI 提示） */
  purpose?: string;
}

export interface LockEnd {
  pieceId: string;
  portId: string;
}

export interface LockSpec {
  id: string;
  windowId: string;
  a: LockEnd;
  b: LockEnd;
  label: string;
}

export interface WindowSpec {
  id: string;
  name: string;
  /** 窗条内宽（分） */
  width: number;
  /** 该窗承载的长句片段（纸面阅读顺序） */
  sentencePart: string;
  /** 内容块 id 顺序（长句字序） */
  contentIds: string[];
  /**
   * 缺口 id，长度 = contentIds.length + 1：
   * gapIds[0] 在首个内容块之前（左缘），
   * gapIds[i] 在 content[i-1] 与 content[i] 之间，
   * gapIds[n] 在末个内容块之后（右缘承力边）。
   */
  gapIds: string[];
  bearingGapId: string;
  locks: LockSpec[];
  /** 题面给定、已固定在窗内的可读词组（不可回箱） */
  fixedPhraseIds: string[];
}

/** 一个缺口上的实物放置：哪件家具、弹性跨度取多少 */
export interface GapPlacement {
  pieceId: string;
  span: number;
}

/** 以 gapId 为键的一窗排法 */
export type WindowLayout = Record<string, GapPlacement>;

export interface PinChoice {
  windowId: string;
  pieceId: string;
  /** 钉住时该块左缘在纸面上的绝对列坐标 */
  atX: number;
  label: string;
}

export interface TwinLayout {
  windows: Record<string, WindowLayout>;
  pin?: PinChoice | null;
}

export interface TwinScenario {
  id: 'decoy' | 'middleFix' | 'reference';
  label: string;
  tag: string;
  description: string;
  layout: TwinLayout;
}

export interface TwinInstance {
  id: string;
  title: string;
  sentence: string;
  brief: string;
  windows: WindowSpec[];
  pieces: Piece[];
  /** 允许的钉位（钉一枚块后再算剩余空间） */
  pinOptions: PinChoice[];
  /** 求解器默认采用的枢钉 */
  canonicalPin: PinChoice;
  /** 已用脚本验证的参考答案排法 */
  reference: TwinLayout;
  scenarios: TwinScenario[];
}

export type IssueCategory = 'stroke-break' | 'occupancy';

export interface LayoutIssue {
  category: IssueCategory;
  code:
    | 'tongue-offset'
    | 'lane-mismatch'
    | 'gap-empty'
    | 'piece-missing'
    | 'span-range'
    | 'width-fill'
    | 'support-missing'
    | 'duplicate-piece'
    | 'pin-conflict';
  windowId?: string;
  gapId?: string;
  lockId?: string;
  pieceId?: string;
  /** 断笔错开量（列，带符号） */
  offset?: number;
  message: string;
}

export interface LockCheck {
  lock: LockSpec;
  satisfied: boolean;
  laneMatch: boolean;
  xa: number;
  xb: number;
  offset: number;
  requiredSpan?: number;
  jointGapId?: string;
}

export interface WindowGeometry {
  window: WindowSpec;
  /** 按纸面从左到右的段（缺口与内容块交替） */
  segments: Array<{
    kind: 'gap' | 'content';
    id: string;
    pieceId: string;
    x: number;
    width: number;
    span?: number;
  }>;
  /** 每个内容块左缘的纸面 x */
  contentStart: Record<string, number>;
  total: number;
  spanSum: number;
  contentSum: number;
}

export interface Diagnosis {
  ok: boolean;
  issues: LayoutIssue[];
  locks: LockCheck[];
  usedPieces: Array<{ pieceId: string; windowId: string; gapId: string }>;
}

export interface SolveResult {
  status: 'solved' | 'unsolvable';
  layout?: TwinLayout;
  /** 求解器搜索过的窗级候选数（调试/说明用） */
  explored?: number;
  reason?: string;
}
