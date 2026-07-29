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
    art: '白豕蛊.png',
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
    defId: 'long_xiang_ju_li', name: '龙象巨力蛊', rank: 4, school: '力道', rarity: 'rare',
    cost: 1, cardType: 'power', desc: '抽一张牌，并力量 +1',
    effects: [{ type: 'power', value: 1, target: 'self' }, { type: 'draw', amount: 1, target: 'self' }],
    upgrade: { cost: 0, effects: [{ type: 'power', value: 1, target: 'self' }, { type: 'draw', amount: 1, target: 'self' }], desc: '抽一张牌，并力量 +1' },
    art: '龙象巨力蛊.png',
  },
  qing_niu_lao_li: {
    defId: 'qing_niu_lao_li', name: '青牛劳力蛊', rank: 3, school: '力道', rarity: 'rare',
    cost: 1, cardType: 'power',
    desc: '本回合伤害 +3，若本回合上一张蛊虫为同流派，额外获取3真气。',
    effects: [{ type: 'buff', value: 3, target: 'self', comboType: 'defend', comboValue: 3 }],
    upgrade: { effects: [{ type: 'buff', value: 5, target: 'self', comboType: 'defend', comboValue: 5 }], desc: '本回合伤害 +5，若本回合上一张蛊虫为同流派，额外获取5真气。' },
    art: '青牛劳力蛊.png',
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

  // ===== 血道：以血换力（全新重做，16张设计，详见 docs/plans/血道生命机制卡牌_设计方案.md）=====

  // —— 方案1·血气蛊：自伤换抽牌+真元 ——
  xue_qi: {
    defId: 'xue_qi', name: '血气蛊', rank: 2, school: '血道', rarity: 'rare',
    cost: 1, cardType: 'skill', desc: '自伤 2 点，以血气催动：抽 1 张牌，真元 +1。',
    effects: [{ type: 'selfDamage', value: 2, target: 'self' }, { type: 'draw', amount: 1, target: 'self' }, { type: 'gainEnergy', value: 1, target: 'self' }],
    upgrade: { effects: [{ type: 'selfDamage', value: 2, target: 'self' }, { type: 'draw', amount: 2, target: 'self' }, { type: 'gainEnergy', value: 1, target: 'self' }], desc: '自伤 2 点，以血气催动：抽 2 张牌，真元 +1。' },
  },
  // —— 方案2·血战蛊：自伤攻+流血combo ——
  xue_zhan: {
    defId: 'xue_zhan', name: '血战蛊', rank: 2, school: '血道', rarity: 'rare',
    cost: 1, cardType: 'attack', desc: '自伤 2 点，造成 5 点伤。若本回合上一张蛊虫为同流派，额外施加 2 层流血。',
    effects: [{ type: 'selfDamage', value: 2, target: 'self' }, { type: 'attack', value: 5, target: 'enemy', comboType: 'bleed', comboValue: 2 }],
    upgrade: { effects: [{ type: 'selfDamage', value: 2, target: 'self' }, { type: 'attack', value: 8, target: 'enemy', comboType: 'bleed', comboValue: 4 }], desc: '自伤 2 点，造成 8 点伤。若本回合上一张蛊虫为同流派，额外施加 4 层流血。' },
  },
  // —— 方案3·血手印蛊：自伤防+流血combo ——
  xue_shou_yin: {
    defId: 'xue_shou_yin', name: '血手印蛊', rank: 2, school: '血道', rarity: 'rare',
    cost: 1, cardType: 'skill', desc: '自伤 3 点，以血印护体：获得 8 真气。若本回合上一张蛊虫为同流派，额外施加 2 层流血。',
    effects: [{ type: 'selfDamage', value: 3, target: 'self' }, { type: 'defend', value: 8, target: 'self', comboType: 'bleed', comboValue: 2 }],
    upgrade: { effects: [{ type: 'selfDamage', value: 3, target: 'self' }, { type: 'defend', value: 11, target: 'self', comboType: 'bleed', comboValue: 4 }], desc: '自伤 3 点，以血印护体：获得 11 真气。若本回合上一张蛊虫为同流派，额外施加 4 层流血。' },
  },
  // —— 方案4·血影蛊：已损生命增益攻击 ——
  xue_ying: {
    defId: 'xue_ying', name: '血影蛊', rank: 3, school: '血道', rarity: 'rare',
    cost: 1, cardType: 'attack', desc: '造成 4 点伤。你的生命越低血影越凶：已损失生命每 10 点，额外 +1 伤。',
    effects: [{ type: 'bloodScaling', value: 4, target: 'enemy', perMissingHp: 10, bonusType: 'attack', bonusValue: 1 }],
    upgrade: { effects: [{ type: 'bloodScaling', value: 6, target: 'enemy', perMissingHp: 8, bonusType: 'attack', bonusValue: 1 }], desc: '造成 6 点伤。你的生命越低血影越凶：已损失生命每 8 点，额外 +1 伤。' },
  },
  // —— 方案5·血颅蛊：高费攻+combo+击杀maxHp ——
  xue_lu: {
    defId: 'xue_lu', name: '血颅蛊', rank: 4, school: '血道', rarity: 'epic', onKillGainMaxHp: 3,
    cost: 2, cardType: 'attack', desc: '造成 10 点伤。若本回合上一张蛊虫为同流派，额外 +5 伤。以此蛊击杀敌人时，永久最大生命 +3。',
    effects: [{ type: 'attack', value: 10, target: 'enemy', comboType: 'attack', comboValue: 5 }],
    upgrade: { onKillGainMaxHp: 5, effects: [{ type: 'attack', value: 14, target: 'enemy', comboType: 'attack', comboValue: 5 }], desc: '造成 14 点伤。若本回合上一张蛊虫为同流派，额外 +5 伤。以此蛊击杀敌人时，永久最大生命 +5。' },
  },
  // —— 方案6·经血蛊：自伤换敌人流血铺层 ——
  jing_xue: {
    defId: 'jing_xue', name: '经血蛊', rank: 2, school: '血道', rarity: 'rare',
    cost: 1, cardType: 'skill', desc: '自伤 3 点，以经血染敌：使敌人流血 3 层。',
    effects: [{ type: 'selfDamage', value: 3, target: 'self' }, { type: 'bleed', value: 3, target: 'enemy' }],
    upgrade: { effects: [{ type: 'selfDamage', value: 2, target: 'self' }, { type: 'bleed', value: 5, target: 'enemy' }], desc: '自伤 2 点，以经血染敌：使敌人流血 5 层。' },
  },
  // —— 方案7·血神子：仙蛊·已损生命爆发+回血 ——
  xue_shen_zi: {
    defId: 'xue_shen_zi', name: '血神子', rank: 6, school: '血道', rarity: 'legendary', isImmortal: true,
    cost: 2, cardType: 'attack', exhaust: true, desc: '消耗。造成 12 点伤，并由血神子群噬咬追加已损失生命 ÷ 3 的额外伤害，回复 8 血。',
    effects: [{ type: 'bloodScaling', value: 12, target: 'enemy', perMissingHp: 3, bonusType: 'attack', bonusValue: 1 }, { type: 'heal', value: 8, target: 'self' }],
    upgrade: { effects: [{ type: 'bloodScaling', value: 16, target: 'enemy', perMissingHp: 2, bonusType: 'attack', bonusValue: 1 }, { type: 'heal', value: 12, target: 'self' }], desc: '消耗。造成 16 点伤，并由血神子群噬咬追加已损失生命 ÷ 2 的额外伤害，回复 12 血。' },
  },
  // —— 方案8·血滴子：递增成长进攻+自伤 ——
  xue_di_zi: {
    defId: 'xue_di_zi', name: '血滴子', rank: 3, school: '血道', rarity: 'rare',
    cost: 1, cardType: 'attack', desc: '造成 {{DMG}} 点伤，本场战斗每使用一次，递增 2 点伤。自伤 1 点以精血喂养血滴子。',
    effects: [{ type: 'attack', value: 3, target: 'enemy', increment: 2 }, { type: 'selfDamage', value: 1, target: 'self' }],
    upgrade: { effects: [{ type: 'attack', value: 5, target: 'enemy', increment: 3 }, { type: 'selfDamage', value: 1, target: 'self' }], desc: '造成 {{DMG}} 点伤，本场战斗每使用一次，递增 3 点伤。自伤 1 点以精血喂养血滴子。' },
  },
  // —— 方案9·噬血蛊：流血引爆+回血 ——
  shi_xue: {
    defId: 'shi_xue', name: '噬血蛊', rank: 3, school: '血道', rarity: 'rare',
    cost: 1, cardType: 'attack', desc: '造成 4 点伤并引爆敌身流血伤口（即时结算并减半），撕裂伤口额外 +6 伤并吸食鲜血回复 3 血。',
    effects: [{ type: 'attack', value: 4, target: 'enemy' }, { type: 'detonate', target: 'enemy', bonusDamage: 6, healOnDetonate: 3 }],
    upgrade: { effects: [{ type: 'attack', value: 6, target: 'enemy' }, { type: 'detonate', target: 'enemy', bonusDamage: 8, healOnDetonate: 5 }], desc: '造成 6 点伤并引爆敌身流血伤口。撕裂伤口额外 +8 伤并吸食鲜血回复 5 血。' },
  },
  // —— 方案10·浴血蛊：护体+combo ——
  yu_xue: {
    defId: 'yu_xue', name: '浴血蛊', rank: 2, school: '血道', rarity: 'rare',
    cost: 1, cardType: 'skill', desc: '获得 6 真气，浴血加护。若本回合上一张蛊虫为同流派，额外护体 +1。',
    effects: [{ type: 'defend', value: 6, target: 'self', comboType: 'guard', comboValue: 1 }],
    upgrade: { effects: [{ type: 'defend', value: 9, target: 'self', comboType: 'guard', comboValue: 2 }], desc: '获得 9 真气，浴血加护。若本回合上一张蛊虫为同流派，额外护体 +2。' },
  },
  // —— 方案11·血沸蛊：自伤buff+combo ——
  xue_fei: {
    defId: 'xue_fei', name: '血沸蛊', rank: 2, school: '血道', rarity: 'rare',
    cost: 1, cardType: 'skill', desc: '自伤 2 点，血沸激战：本回合伤害 +2。若本回合上一张蛊虫为同流派，额外再 +2 伤。',
    effects: [{ type: 'selfDamage', value: 2, target: 'self' }, { type: 'buff', value: 2, target: 'self', comboType: 'buff', comboValue: 2 }],
    upgrade: { effects: [{ type: 'selfDamage', value: 2, target: 'self' }, { type: 'buff', value: 3, target: 'self', comboType: 'buff', comboValue: 2 }], desc: '自伤 2 点，血沸激战：本回合伤害 +3。若本回合上一张蛊虫为同流派，额外再 +2 伤。' },
  },
  // —— 方案12·血怒蛊：半血门槛高伤+主动引爆流血 ——
  xue_nu: {
    defId: 'xue_nu', name: '血怒蛊', rank: 4, school: '血道', rarity: 'rare',
    cost: 1, cardType: 'attack', playCondition: { hpPercentBelow: 0.5 }, desc: '仅当生命 < 50% ({{HP}}) 可催动：血怒一击造成 14 点伤，并引爆敌身流血伤口。',
    effects: [{ type: 'attack', value: 14, target: 'enemy' }, { type: 'detonate', target: 'enemy' }],
    upgrade: { playCondition: { hpPercentBelow: 0.6 }, effects: [{ type: 'attack', value: 18, target: 'enemy' }, { type: 'detonate', target: 'enemy' }], desc: '仅当生命 < 60% ({{HP}}) 可催动：血怒一击造成 18 点伤，并引爆敌身流血伤口。' },
  },
  // —— 方案13·血幕天华蛊：吸血护盾+消耗 ——
  xue_mu_tian_hua: {
    defId: 'xue_mu_tian_hua', name: '血幕天华蛊', rank: 5, school: '血道', rarity: 'epic',
    cost: 2, cardType: 'skill', exhaust: true, desc: '消耗。造成 8 点伤，并以溅出的鲜血结成血幕天华：获得等量真气。',
    effects: [{ type: 'attack', value: 8, target: 'enemy', blockOnDamageRatio: 1.0 }],
    upgrade: { effects: [{ type: 'attack', value: 12, target: 'enemy', blockOnDamageRatio: 1.2 }], desc: '消耗。造成 12 点伤，并以溅出的鲜血结成血幕天华：获得 120% 伤害量真气。' },
  },
  // —— 方案14·血汗蛊：已损生命转防御+retain ——
  xue_han: {
    defId: 'xue_han', name: '血汗蛊', rank: 3, school: '血道', rarity: 'rare',
    cost: 1, cardType: 'skill', retain: true, desc: '保留。血汗渗出结成痂：获得等同于已损失生命 ÷ 5 的真气（最低 3）。',
    effects: [{ type: 'bloodScaling', value: 3, target: 'self', perMissingHp: 5, bonusType: 'defend', bonusValue: 1 }],
    upgrade: { effects: [{ type: 'bloodScaling', value: 5, target: 'self', perMissingHp: 4, bonusType: 'defend', bonusValue: 1 }], desc: '保留。血汗渗出结成痂：获得等同于已损失生命 ÷ 4 的真气（最低 5）。' },
  },
  // —— 方案15·血河蛊：半血自伤换永久上限 ——
  xue_he: {
    defId: 'xue_he', name: '血河蛊', rank: 4, school: '血道', rarity: 'rare',
    cost: 2, cardType: 'skill', desc: '燃尽当下半数精血，铸入血海：永久生命上限 +4。',
    effects: [{ type: 'selfDamage', value: 0, target: 'self', selfDamageRatio: 0.5 }, { type: 'gainMaxHp', value: 4, target: 'self' }],
    upgrade: { effects: [{ type: 'selfDamage', value: 0, target: 'self', selfDamageRatio: 0.5 }, { type: 'gainMaxHp', value: 8, target: 'self' }], desc: '燃尽当下半数精血，铸入血海：永久生命上限 +8。' },
  },
  // —— 方案16·血誓蛊：降上限换应急回血 ——
  xue_shi: {
    defId: 'xue_shi', name: '血誓蛊', rank: 3, school: '血道', rarity: 'rare',
    cost: 1, cardType: 'skill', desc: '立血誓削去 8 点血海容量：永久生命上限 -8，并即刻回复 22 生命。',
    effects: [{ type: 'loseMaxHp', value: 8, target: 'self', clampCurrent: true }, { type: 'heal', value: 22, target: 'self' }],
    upgrade: { effects: [{ type: 'loseMaxHp', value: 6, target: 'self', clampCurrent: true }, { type: 'heal', value: 30, target: 'self' }], desc: '立血誓削去 6 点血海容量：永久生命上限 -6，并即刻回复 30 生命。' },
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
    desc: '仅当生命 < 20% ({{HP}}) 可催动：回 12 血，抽 2 张牌，真元 +2。20% 概率失败。',
    effects: [{ type: 'heal', value: 12, target: 'self' }, { type: 'draw', amount: 2, target: 'self' }, { type: 'gainEnergy', value: 2, target: 'self' }],
    upgrade: { playCondition: { hpPercentBelow: 0.25 }, dudChance: 0.15, exhaust: true, retain: true, effects: [{ type: 'heal', value: 18, target: 'self' }, { type: 'draw', amount: 2, target: 'self' }, { type: 'gainEnergy', value: 3, target: 'self' }], desc: '仅当生命 < 25% ({{HP}}) 可催动：回 18 血，抽 2 张牌，真元 +3。15% 概率失败。' },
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
    art: '骏马驰力蛊.png',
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
    cost: 2, cardType: 'power', desc: '力量 +5',
    effects: [{ type: 'power', value: 5, target: 'self' }],
    upgrade: { cost: 1, effects: [{ type: 'power', value: 8, target: 'self' }], desc: '力量 +8' },
    art: '力量蛊.png',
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
    desc: '造成两段5点伤，每段均可加持力量',
    effects: [
      { type: 'attack', value: 5, target: 'enemy', comboValue: 0 },
      { type: 'attack', value: 5, target: 'enemy', comboValue: 0 },
    ],
    upgrade: { effects: [
      { type: 'attack', value: 5, target: 'enemy' },
      { type: 'attack', value: 5, target: 'enemy' },
      { type: 'attack', value: 5, target: 'enemy' },
    ], desc: '造成三段5点伤，每段均可加持力量' },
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
      { type: 'buff', value: 3, target: 'self', comboType: 'attack', comboValue: 3 },
    ],
    upgrade: { effects: [
      { type: 'buff', value: 5, target: 'self', comboType: 'attack', comboValue: 5 },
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
