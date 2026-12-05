import type { Chapter } from '../../../shared/document';

export const chapters: readonly Chapter[] = [
  {
    id: 'rain', title: '听雨开门', place: '木门机关',
    hint: '第一字是云里落下的水，第二字说它往哪里去。末两字是对门闩下的命令。',
    symbols: ['云下的水', '从高到低', '解闩', '木门'], answer: '雨落开门', unlocked: '木门的横闩抬起。',
  },
  {
    id: 'moon', title: '门后见月', place: '月窗机关',
    hint: '先写出门的状态，再写视线遇见的天上来客。',
    symbols: ['刚开启的木门', '解闩', '目所及', '夜间圆盘'], answer: '门开见月', unlocked: '窗棂转过铜轴，映出月光。',
  },
  {
    id: 'river', title: '山河照影', place: '册匣机关',
    hint: '将上一间房看见的光带来。它正照着远峰和坡脚的长水。',
    symbols: ['夜间圆盘', '投下光', '远峰', '长水'], answer: '月照山河', unlocked: '册匣解开，露出三扇机关的印记。',
  },
];
