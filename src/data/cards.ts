import type { CardDef } from '../game/types';

// ===== 凡蛊配置（1-5转，可重复获得）=====
// 覆盖六大流派：力道/智道/炼道/血道/食道/变化道
// 杀招联动：comboType 表示"本回合已打出同流派蛊虫时"的额外效果

export const CARD_DEFS: Record<string, CardDef> = {
  // —— 力道：攻击向 ——
  bai_shi: {
    defId: 'bai_shi', name: '白豕蛊', rank: 1, school: '力道', rarity: 'rare',
    cost: 1, desc: '造成 5 点伤。若本回合上一张蛊虫为同流派，额外 +3 伤。',
    effects: [{ type: 'attack', value: 5, target: 'enemy', comboType: 'attack', comboValue: 3 }],
    upgrade: { effects: [{ type: 'attack', value: 8, target: 'enemy', comboType: 'attack', comboValue: 3 }], desc: '造成 8 点伤。若本回合上一张蛊虫为同流派，额外 +3 伤。' },
    sfx: 'attack.mp3',
  },
  // 基础防御（对应尖塔"防御"1费5格挡）
  fan_tie: {
    defId: 'fan_tie', name: '凡铁蛊', rank: 1, school: '炼道', rarity: 'rare',
    cost: 1, desc: '获得 5 真气。',
    effects: [{ type: 'defend', value: 5, target: 'self' }],
    upgrade: { effects: [{ type: 'defend', value: 8, target: 'self' }], desc: '获得 8 真气。' },
    sfx: 'defend.mp3',
  },
  long_xiang_ju_li: {
    defId: 'long_xiang_ju_li', name: '龙象巨力蛊', rank: 2, school: '力道', rarity: 'rare',
    cost: 2, desc: '造成 12 点伤，并获得 4 真气。',
    effects: [{ type: 'attack', value: 12, target: 'enemy' }, { type: 'defend', value: 4, target: 'self' }],
    upgrade: { effects: [{ type: 'attack', value: 16, target: 'enemy' }, { type: 'defend', value: 6, target: 'self' }], desc: '造成 16 点伤，并获得 6 真气。' },
  },
  qing_niu_lao_li: {
    defId: 'qing_niu_lao_li', name: '青牛劳力蛊', rank: 3, school: '力道', rarity: 'rare',
    cost: 1, cardType: 'power',
    desc: '本回合伤害 +3，若本回合上一张蛊虫为同流派，额外获取3真气。',
    effects: [{ type: 'buff', value: 3, target: 'self', comboType: 'defend', comboValue: 3 }],
    upgrade: { effects: [{ type: 'buff', value: 5, target: 'self', comboType: 'defend', comboValue: 5 }], desc: '本回合伤害 +5，若本回合上一张蛊虫为同流派，额外获取5真气。' },
  },

  // —— 智道：抽牌/控场 ——
  suan_ji: {
    defId: 'suan_ji', name: '算计蛊', rank: 1, school: '智道', rarity: 'rare',
    cost: 1, desc: '抽 2 张牌。',
    effects: [{ type: 'draw', amount: 2, target: 'self' }],
    upgrade: { effects: [{ type: 'draw', amount: 3, target: 'self' }], desc: '抽 3 张牌。' },
  },
  qian_xi: {
    defId: 'qian_xi', name: '潜袭蛊', rank: 2, school: '智道', rarity: 'rare',
    cost: 1, desc: '造成 5 点伤，抽 1 张牌。若本回合上一张蛊虫为同流派，额外 +2 伤。',
    effects: [{ type: 'attack', value: 5, target: 'enemy', comboType: 'attack', comboValue: 2 }, { type: 'draw', amount: 1, target: 'self' }],
    upgrade: { effects: [{ type: 'attack', value: 8, target: 'enemy', comboType: 'attack', comboValue: 2 }, { type: 'draw', amount: 1, target: 'self' }], desc: '造成 8 点伤，抽 1 张牌。若本回合上一张蛊虫为同流派，额外 +2 伤。' },
  },
  tian_ji: {
    defId: 'tian_ji', name: '天机蛊', rank: 4, school: '智道', rarity: 'rare',
    cost: 0, desc: '抽 1 张牌，本回合真元 +1。窥探天机折寿：本次打出扣血 {{DMG}}，之后逐次递增。',
    effects: [{ type: 'draw', amount: 1, target: 'self' }, { type: 'gainEnergy', value: 1, target: 'self' }, { type: 'attack', value: 1, target: 'self', increment: 2 }],
    upgrade: { effects: [{ type: 'draw', amount: 2, target: 'self' }, { type: 'gainEnergy', value: 1, target: 'self' }, { type: 'attack', value: 1, target: 'self', increment: 2 }], desc: '抽 2 张牌，本回合真元 +1。窥探天机折寿：本次打出扣血 {{DMG}}，之后逐次递增。' },
  },

  // —— 炼道：防御/强化 ——
  rong_lu: {
    defId: 'rong_lu', name: '熔炉蛊', rank: 2, school: '炼道', rarity: 'rare',
    cost: 1, cardType: 'power', exhaust: true, desc: '护体+2',
    effects: [{ type: 'guard', value: 2, target: 'self' }],
    upgrade: { effects: [{ type: 'guard', value: 3, target: 'self' }], desc: '护体+3' },
  },
  lian_hua: {
    defId: 'lian_hua', name: '炼化蛊', rank: 3, school: '炼道', rarity: 'rare',
    cost: 2, desc: '获得 14 真气，并回 4 血。',
    effects: [{ type: 'defend', value: 14, target: 'self' }, { type: 'heal', value: 4, target: 'self' }],
    upgrade: { effects: [{ type: 'defend', value: 18, target: 'self' }, { type: 'heal', value: 6, target: 'self' }], desc: '获得 18 真气，并回 6 血。' },
  },

  // —— 血道：毒/持续伤害 ——
  du_gu: {
    defId: 'du_gu', name: '毒蛊', rank: 2, school: '血道', rarity: 'rare',
    cost: 1, desc: '使敌人中毒 4（每回合掉血）。',
    effects: [{ type: 'poison', value: 4, target: 'enemy' }],
    upgrade: { effects: [{ type: 'poison', value: 6, target: 'enemy' }], desc: '使敌人中毒 6（每回合掉血）。' },
  },
  liu_xue_gu: {
    defId: 'liu_xue_gu', name: '流血蛊', rank: 2, school: '血道', rarity: 'rare',
    cost: 1, desc: '使敌人流血 4（每回合掉血，无法被真气抵挡）。',
    effects: [{ type: 'bleed', value: 4, target: 'enemy' }],
    upgrade: { effects: [{ type: 'bleed', value: 6, target: 'enemy' }], desc: '使敌人流血 6（每回合掉血，无法被真气抵挡）。' },
  },
  xue_ji: {
    defId: 'xue_ji', name: '血祭蛊', rank: 3, school: '血道', rarity: 'rare',
    cost: 1, desc: '造成 7 点伤，并回 3 血。若本回合上一张蛊虫为同流派，额外 +3 伤。',
    effects: [{ type: 'attack', value: 7, target: 'enemy', comboType: 'attack', comboValue: 3 }, { type: 'heal', value: 3, target: 'self' }],
    upgrade: { effects: [{ type: 'attack', value: 10, target: 'enemy', comboType: 'attack', comboValue: 3 }, { type: 'heal', value: 4, target: 'self' }], desc: '造成 10 点伤，并回 4 血。若本回合上一张蛊虫为同流派，额外 +3 伤。' },
  },

  // —— 食道：资源/续航 ——
  shi_li: {
    defId: 'shi_li', name: '食利蛊', rank: 1, school: '食道', rarity: 'rare',
    cost: 1, desc: '获得 5 真气。',
    effects: [{ type: 'defend', value: 5, target: 'self' }],
    upgrade: { effects: [{ type: 'defend', value: 8, target: 'self' }], desc: '获得 8 真气。' },
  },
  can_bao: {
    defId: 'can_bao', name: '餐饱蛊', rank: 3, school: '食道', rarity: 'rare',
    cost: 2, desc: '回 10 血，抽 1 张牌。',
    effects: [{ type: 'heal', value: 10, target: 'self' }, { type: 'draw', amount: 1, target: 'self' }],
    upgrade: { effects: [{ type: 'heal', value: 14, target: 'self' }, { type: 'draw', amount: 2, target: 'self' }], desc: '回 14 血，抽 2 张牌。' },
  },

  // —— 变化道：形态/强化攻击 ——
  bian_hua: {
    defId: 'bian_hua', name: '变化蛊', rank: 2, school: '变化道', rarity: 'rare',
    cost: 1, desc: '造成 4 点伤并本回合伤害 +1。',
    effects: [{ type: 'attack', value: 4, target: 'enemy' }, { type: 'buff', value: 1, target: 'self' }],
    upgrade: { effects: [{ type: 'attack', value: 7, target: 'enemy' }, { type: 'buff', value: 1, target: 'self' }], desc: '造成 7 点伤并本回合伤害 +1。' },
  },
  hua_shen: {
    defId: 'hua_shen', name: '化神蛊', rank: 4, school: '变化道', rarity: 'epic',
    cost: 2, desc: '造成 10 点伤，获得 6 真气，本回合伤害 +2。若本回合上一张蛊虫为同流派，额外 +4 伤。',
    effects: [{ type: 'attack', value: 10, target: 'enemy', comboType: 'attack', comboValue: 4 }, { type: 'defend', value: 6, target: 'self' }, { type: 'buff', value: 2, target: 'self' }],
    upgrade: { effects: [{ type: 'attack', value: 14, target: 'enemy', comboType: 'attack', comboValue: 4 }, { type: 'defend', value: 8, target: 'self' }, { type: 'buff', value: 2, target: 'self' }], desc: '造成 14 点伤，获得 8 真气，本回合伤害 +2。若本回合上一张蛊虫为同流派，额外 +4 伤。' },
  },

  // —— 仙蛊（6-9转，唯一、强力，作为顶级奖励）——
  chun_qiu_chan: {
    defId: 'chun_qiu_chan', name: '春秋蝉', rank: 6, school: '智道', rarity: 'legendary', isImmortal: true,
    cost: 1, exhaust: true, retain: true, playCondition: { hpPercentBelow: 0.2 }, dudChance: 0.2,
    desc: '仅当生命 < 20% ({{HP}}) 方可催动：回 12 血，抽 2 张牌，真元 +2。有 20% 概率失败。',
    effects: [{ type: 'heal', value: 12, target: 'self' }, { type: 'draw', amount: 2, target: 'self' }, { type: 'gainEnergy', value: 2, target: 'self' }],
    upgrade: { playCondition: { hpPercentBelow: 0.25 }, dudChance: 0.15, exhaust: true, retain: true, effects: [{ type: 'heal', value: 18, target: 'self' }, { type: 'draw', amount: 2, target: 'self' }, { type: 'gainEnergy', value: 3, target: 'self' }], desc: '仅当生命 < 25% ({{HP}}) 方可催动：回 18 血，抽 2 张牌，真元 +3。有 15% 概率失败。' },
    art: '春秋蝉.png',
    sfx: 'chun_qiu_chan.mp3',
  },
  ding_xian_you: {
    defId: 'ding_xian_you', name: '定仙游', rank: 7, school: '变化道', rarity: 'legendary', isImmortal: true,
    cost: 2, desc: '造成 18 点伤，获得 12 真气，本回合伤害 +3。',exhaust: true,
    effects: [{ type: 'attack', value: 18, target: 'enemy' }, { type: 'defend', value: 12, target: 'self' }, { type: 'buff', value: 3, target: 'self' }],
    upgrade: { effects: [{ type: 'attack', value: 24, target: 'enemy' }, { type: 'defend', value: 16, target: 'self' }, { type: 'buff', value: 3, target: 'self' }], desc: '造成 24 点伤，获得 16 真气，本回合伤害 +3。' },
    art: '定仙游.png',
    sfx: 'ding_xian_you.mp3',
  },

  // ===== 特殊蛊虫：消耗 / 状态 / 技能 / 势蛊 =====

  // —— 消耗牌（打出后移出本场）——
  jun_ma_chi_li: {
    defId: 'jun_ma_chi_li', name: '骏马驰力蛊', rank: 3, school: '力道', rarity: 'rare',
    cost: 1, cardType: 'attack', exhaust: true, desc: '造成 16 点伤。',
    effects: [{ type: 'attack', value: 16, target: 'enemy' }],
    upgrade: { effects: [{ type: 'attack', value: 24, target: 'enemy' }], desc: '造成 24 点伤。' },
  },
  hua_jie: {
    defId: 'hua_jie', name: '化劫蛊', rank: 2, school: '智道', rarity: 'rare',
    cost: 0, cardType: 'skill', exhaust: true, desc: '抽 2 张牌，本回合真元 +1。',
    effects: [{ type: 'draw', amount: 2, target: 'self' }, { type: 'gainEnergy', value: 1, target: 'self' }],
    upgrade: { effects: [{ type: 'draw', amount: 3, target: 'self' }, { type: 'gainEnergy', value: 1, target: 'self' }], desc: '抽 3 张牌，本回合真元 +1。' },
  },

  // —— 术蛊·软控牌（给敌人施加负面状态，多为消耗）——
  xu_ruo: {
    defId: 'xu_ruo', name: '虚弱蛊', rank: 2, school: '智道', rarity: 'rare',
    cost: 1, cardType: 'skill', exhaust: true, desc: '使敌人陷入虚弱 3（其伤害 -25%，每回合 -1）。',
    effects: [{ type: 'weaken', value: 3, target: 'enemy' }],
    upgrade: { effects: [{ type: 'weaken', value: 5, target: 'enemy' }], desc: '使敌人陷入虚弱 5（其伤害 -25%，每回合 -1）。' },
  },
  yi_shang: {
    defId: 'yi_shang', name: '易伤蛊', rank: 2, school: '血道', rarity: 'rare',
    cost: 1, cardType: 'skill', exhaust: true, desc: '使敌人陷入易伤 3（其受到伤害 +50%，每回合 -1）。',
    effects: [{ type: 'vulnerable', value: 3, target: 'enemy' }],
    upgrade: { effects: [{ type: 'vulnerable', value: 5, target: 'enemy' }], desc: '使敌人陷入易伤 5（其受到伤害 +50%，每回合 -1）。' },
  },
  wu_mian: {
    defId: 'wu_mian', name: '五眠蛊', rank: 4, school: '变化道', rarity: 'epic',
    cost: 2, cardType: 'skill', exhaust: true, desc: '使敌人陷入虚弱 3 且易伤 3。',
    effects: [{ type: 'weaken', value: 3, target: 'enemy' }, { type: 'vulnerable', value: 3, target: 'enemy' }],
    upgrade: { effects: [{ type: 'weaken', value: 4, target: 'enemy' }, { type: 'vulnerable', value: 4, target: 'enemy' }], desc: '使敌人陷入虚弱 4 且易伤 4。' },
  },

  // —— 技能牌（纯功能：护盾/抽牌/续航）——
  ling_yu: {
    defId: 'ling_yu', name: '灵御蛊', rank: 2, school: '炼道', rarity: 'rare',
    cost: 1, cardType: 'skill', desc: '获得 11 真气。',
    effects: [{ type: 'defend', value: 11, target: 'self' }],
    upgrade: { effects: [{ type: 'defend', value: 15, target: 'self' }], desc: '获得 15 真气。' },
  },
  tong_xuan: {
    defId: 'tong_xuan', name: '通玄蛊', rank: 3, school: '智道', rarity: 'rare',
    cost: 1, cardType: 'skill', desc: '抽 3 张牌，本回合真元 +1。发动后本回合无法再抽卡。',
    effects: [{ type: 'draw', amount: 3, target: 'self' }, { type: 'gainEnergy', value: 1, target: 'self' }],
    forbidDraw: true,
    upgrade: { effects: [{ type: 'draw', amount: 4, target: 'self' }, { type: 'gainEnergy', value: 1, target: 'self' }], desc: '抽 4 张牌，本回合真元 +1。发动后本回合无法再抽卡。' },
  },
  gui_yuan: {
    defId: 'gui_yuan', name: '归元蛊', rank: 3, school: '食道', rarity: 'rare',
    cost: 2, cardType: 'skill', desc: '回 8 血，获得 8 真气。',
    effects: [{ type: 'heal', value: 8, target: 'self' }, { type: 'defend', value: 8, target: 'self' }],
    upgrade: { effects: [{ type: 'heal', value: 12, target: 'self' }, { type: 'defend', value: 12, target: 'self' }], desc: '回 12 血，获得 12 真气。' },
  },

  // —— 势蛊·仙蛊（本场常驻强化）——
  li_liang: {
    defId: 'li_liang', name: '力量蛊', rank: 9, school: '力道', rarity: 'legendary', isImmortal: true,
    cost: 1, cardType: 'power', exhaust: true, desc: '力量 +5',
    effects: [{ type: 'power', value: 5, target: 'self' }],
    upgrade: { effects: [{ type: 'power', value: 8, target: 'self' }], desc: '力量 +8' },
  },

  // ===== 力道体系扩展（设计方案落地：docs/plans/力道体系_设计方案.md）=====
  // 与 public/data/cards.csv 保持同步：杀招联动(combo)现已支持 attack/defend/guard/draw
  // 四类外挂 comboType（见 combat.ts applyComboBonus），防御/增益/抽牌卡可直接以
  // comboType 表达联动，无需再借小额 attack 落地。

  ku_li: {
    defId: 'ku_li', name: '苦力蛊', rank: 4, school: '力道', rarity: 'rare', cost: 2,
    cardType: 'attack',
    desc: '自伤 4 点，造成 16 点伤。若本回合上一张蛊虫为同流派，额外 +5 伤。',
    effects: [
      { type: 'selfDamage', value: 4, target: 'self' },
      { type: 'attack', value: 16, target: 'enemy', comboType: 'attack', comboValue: 5 },
    ],
    upgrade: { effects: [
      { type: 'selfDamage', value: 4, target: 'self' },
      { type: 'attack', value: 20, target: 'enemy', comboType: 'attack', comboValue: 5 },
    ], desc: '自伤 4 点，造成 20 点伤。若本回合上一张蛊虫为同流派，额外 +5 伤。' },
    sfx: 'attack.mp3',
    art: '苦力蛊.png',
  },
  quan_li_yi_fu: {
    defId: 'quan_li_yi_fu', name: '全力以赴蛊', rank: 3, school: '力道', rarity: 'epic', cost: 1,
    cardType: 'skill',
    desc: '造成 {{DMG}} 点伤，本场战斗每使用一次，递增2点伤。',
    effects: [
      { type: 'attack', value: 3, target: 'enemy', increment: 2 },
    ],
    upgrade: { effects: [
      { type: 'attack', value: 5, target: 'enemy', increment: 4 },
      { type: 'draw', amount: 2, target: 'self' },
    ], desc: '造成 {{DMG}} 点伤，本场战斗每使用一次，递增4点伤。' },
    art: '全力以赴蛊.png',
  },
  guan_li: {
    defId: 'guan_li', name: '惯力蛊', rank: 4, school: '力道', rarity: 'rare', cost: 0,
    cardType: 'skill',
    desc: '造成 5 点伤。若本回合上一张蛊虫为同流派，抽2张牌。',
    effects: [
      { type: 'attack', value: 5, target: 'enemy', comboType: 'draw', comboValue: 2 },
    ],
    upgrade: { effects: [
      { type: 'attack', value: 8, target: 'enemy', comboType: 'draw', comboValue: 3 },
    ], desc: '造成 8点伤。若本回合上一张蛊虫为同流派，抽3张牌。' },
    sfx: 'attack.mp3',
    art: '惯力蛊.png',
  },
  li_qi: {
    defId: 'li_qi', name: '力气蛊', rank: 3, school: '力道', rarity: 'rare', cost: 2,
    cardType: 'attack',
    desc: '造成 8 点伤，再造成 8 点伤。若本回合上一张蛊虫为同流派，额外 +3 伤。',
    effects: [
      { type: 'attack', value: 8, target: 'enemy', comboType: 'attack', comboValue: 3 },
      { type: 'attack', value: 8, target: 'enemy' },
    ],
    upgrade: { effects: [
      { type: 'attack', value: 9, target: 'enemy', comboType: 'attack', comboValue: 3 },
      { type: 'attack', value: 9, target: 'enemy' },
    ], desc: '造成 10点伤，再造成 10点伤。若本回合上一张蛊虫为同流派，额外 +3 伤。' },
    sfx: 'attack.mp3',
    art: '力气蛊.png',
  },
  zi_li_geng_sheng: {
    defId: 'zi_li_geng_sheng', name: '自力更生蛊', rank: 3, school: '力道', rarity: 'rare', cost: 1,
    cardType: 'skill',
    desc: '回 4 血，本回合伤害 +1。',
    effects: [
      { type: 'heal', value: 4, target: 'self' },
      { type: 'buff', value: 1, target: 'self' },
    ],
    upgrade: { effects: [
      { type: 'heal', value: 6, target: 'self' },
      { type: 'buff', value: 2, target: 'self' },
    ], desc: '回 6 血，本回合伤害 +2。' },
    art: '自力更生蛊.png',
  },
  zong_xiong_ben_li: {
    defId: 'zong_xiong_ben_li', name: '棕熊本力蛊', rank: 2, school: '力道', rarity: 'rare', cost: 1,
    cardType: 'skill',
    desc: '本回合伤害 +3。若本回合上一张蛊虫为同流派，额外 +3 伤。',
    effects: [
      { type: 'buff', value: 3, target: 'self' },
      { type: 'attack', value: 2, target: 'enemy', comboType: 'attack', comboValue: 3 },
    ],
    upgrade: { effects: [
      { type: 'buff', value: 5, target: 'self' },
      { type: 'attack', value: 2, target: 'enemy', comboType: 'attack', comboValue: 5 },
    ], desc: '本回合伤害 +5。若本回合上一张蛊虫为同流派，额外 +5 伤。' },
    sfx: 'attack.mp3',
    art: '棕熊本力蛊.png',
  },
  jin_gang: {
    defId: 'jin_gang', name: '金罡蛊', rank: 3, school: '力道', rarity: 'rare', cost: 1,
    cardType: 'skill',
    desc: '获得 5 真气。若本回合上一张蛊虫为同流派，额外获得1护体。',
    effects: [
      { type: 'defend', value: 5, target: 'self', comboType: 'guard', comboValue: 1 },
    ],
    upgrade: { effects: [
      { type: 'defend', value: 5, target: 'self', comboType: 'guard', comboValue: 2 },
    ], desc: '获得 5 真气。若本回合上一张蛊虫为同流派，额外获得2护体。' },
    sfx: 'defend.mp3',
    art: '金罡蛊.png',
  },
  tong_pi: {
    defId: 'tong_pi', name: '铜皮蛊', rank: 1, school: '力道', rarity: 'rare', cost: 1,
    cardType: 'skill',
    desc: '获得 5 真气。若本回合上一张蛊虫为同流派，额外获得 3 真气。',
    effects: [
      { type: 'defend', value: 5, target: 'self', comboType: 'defend', comboValue: 3 },
    ],
    upgrade: { effects: [
      { type: 'defend', value: 8, target: 'self', comboType: 'defend', comboValue: 3 },
    ], desc: '获得 8真气。若本回合上一张蛊虫为同流派，额外获得 3 真气。' },
    sfx: 'defend.mp3',
    art: '铜皮蛊.png',
  },
  heng_chong: {
    defId: 'heng_chong', name: '横冲蛊', rank: 2, school: '力道', rarity: 'rare', cost: 1,
    cardType: 'attack',
    desc: '造成 5 点伤。若本回合上一张蛊虫为同流派，额外 +4 伤。',
    effects: [
      { type: 'attack', value: 5, target: 'enemy', comboType: 'attack', comboValue: 4 },
    ],
    upgrade: { effects: [
      { type: 'attack', value: 8, target: 'enemy', comboType: 'attack', comboValue: 4 },
    ], desc: '造成 8 点伤。若本回合上一张蛊虫为同流派，额外 +4 伤。' },
    sfx: 'attack.mp3',
    art: '横冲蛊.png',
  },
  ying_qi: {
    defId: 'ying_qi', name: '硬气蛊', rank: 2, school: '力道', rarity: 'rare', cost: 1,
    cardType: 'skill',
    desc: '获得 3 真气，造成 3 点伤。若本回合上一张蛊虫为同流派，获得 5 真气。',
    effects: [
      { type: 'defend', value: 3, target: 'self' },
      { type: 'attack', value: 3, target: 'enemy', comboType: 'defend', comboValue: 3 },
    ],
    upgrade: { effects: [
      { type: 'defend', value: 9, target: 'self' },
      { type: 'attack', value: 3, target: 'enemy', comboType: 'defend', comboValue: 5 },
    ], desc: '获得 3 真气，造成 3 点伤。若本回合上一张蛊虫为同流派，获得 5 真气。' },
    sfx: 'defend.mp3',
    art: '硬气蛊.png',
  },
  da_li_zhen_wu: {
    defId: 'da_li_zhen_wu', name: '大力真武蛊', rank: 9, school: '力道', rarity: 'legendary',
    isImmortal: true, cost: 2, cardType: 'skill', exhaust: true,
    desc: '重演本回合打出的力道蛊',
    effects: [
      { type: 'replayPlayed', target: 'self', school: '力道', times: 1 },
    ],
    upgrade: { effects: [
      { type: 'replayPlayed', target: 'self', school: '力道', times: 2 },
    ], desc: '重演本回合打出的力道蛊两次' },
    sfx: 'attack.mp3',
    art: '大力真武蛊.png',
  },

  // —— 仙蛊（消耗型，唯一）——
  wang_chuan: {
    defId: 'wang_chuan', name: '忘川蛊', rank: 8, school: '血道', rarity: 'legendary', isImmortal: true,
    cost: 2, cardType: 'attack', exhaust: true, desc: '造成 22 点伤，并使敌人陷入易伤 4。',
    effects: [{ type: 'attack', value: 22, target: 'enemy' }, { type: 'vulnerable', value: 4, target: 'enemy' }],
    upgrade: { effects: [{ type: 'attack', value: 30, target: 'enemy' }, { type: 'vulnerable', value: 6, target: 'enemy' }], desc: '造成 30 点伤，并使敌人陷入易伤 6。' },
  },
};

// 初始牌组（新游戏给的凡蛊）：4 打击 + 4 防御 + 2 过牌，贴近尖塔起手节奏
export const STARTER_DECK: string[] = [
  'bai_shi', 'bai_shi', 'bai_shi', 'bai_shi',
  'fan_tie', 'fan_tie', 'fan_tie', 'fan_tie',
  'suan_ji', 'suan_ji',
];

// 凡蛊池 / 仙蛊池（从 CARD_DEFS 实时计算，确保加载 CSV 配置后自动同步）
export function getRewardPool(): string[] {
  return Object.values(CARD_DEFS)
    .filter((c) => !c.isImmortal)
    .map((c) => c.defId);
}

export function getImmortalPool(): string[] {
  return Object.values(CARD_DEFS)
    .filter((c) => c.isImmortal)
    .map((c) => c.defId);
}
