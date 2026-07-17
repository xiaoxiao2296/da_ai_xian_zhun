import type { GameEvent } from '../game/types';

// ===== 奇遇事件配置 =====
// 参考小说设定：落魄谷精炼魂魄、盗取宿命蛊、五域游历等

export const EVENT_DEFS: GameEvent[] = [
  {
    id: 'luo_po_gu',
    title: '落魄谷',
    text: '你踏入落魄谷，谷中魂魄哀嚎，可精炼自身魂魄增强资质，亦可能反噬。',
    options: [
      {
        label: '精炼魂魄（风险）', desc: '生命上限 +12，但损失 6 当前生命',
        result: { maxHp: 12, hp: -6, text: '魂魄凝实，资质精进，却受反噬之苦。' },
      },
      {
        label: '静观其变', desc: '获得 20 元石', result: { yuanStone: 20, text: '你未敢深涉，却拾得散落元石。' },
      },
    ],
  },
  {
    id: 'dao_tian',
    title: '盗天魔尊遗迹',
    text: '遗迹中残留盗天魔尊的传承，一道虚影问你：欲夺天地之机，敢否？',
    options: [
      {
        label: '夺取机缘', desc: '随机获得一件至宝', result: { randomRelic: true, text: '虚影大笑，赐你一物。' },
      },
      {
        label: '叩首而退', desc: '获得 1 张随机凡蛊入组',
        result: { addCard: 'random', text: '你谦退有礼，获赠一枚凡蛊。' },
      },
    ],
  },
  {
    id: 'wu_yu_shang_ren',
    title: '游方蛊师',
    text: '一位游方蛊师邀你交易，可助你炼化蛊虫，或赠你元石。',
    options: [
      {
        label: '请求炼化', desc: '获得 1 张随机凡蛊',
        result: { addCard: 'random', text: '蛊师随手炼出一枚凡蛊予你。' },
      },
      {
        label: '变卖杂物', desc: '获得 15 元石', result: { yuanStone: 15, text: '你换得些许元石。' },
      },
    ],
  },
];
