// 本文件与 public/data/relics.csv 保持同步；运行时 CSV 会覆盖本默认值，
// 故以 CSV 为准，编辑至宝请改 CSV（勿手改本文件）。
import type { Relic } from '../game/types';

// ===== 至宝（遗物）配置 =====
// 分类：通用至宝（全流派生效） vs 流派专属至宝（仅该流派卡牌触发额外效果）
// 稀有度数值框架（3 级）：稀有 rare=基础值, 史诗 epic≈2.2x, 传说 legendary≈3.6x
// 至宝不可锻造，稀有度固定为初始配置

export const RELIC_DEFS: Record<string, Relic> = {

  // ═══════════════════════════════════════════
  // 通用至宝（通用，全流派生效）
  // ═══════════════════════════════════════════

  ren_zu_zhuan_1: {
    id: 'ren_zu_zhuan_1',
    name: '人祖转_卷1',
    desc: '出牌阶段当蛊虫为空时，获取一枚。',
    trigger: 'handEmpty',
    drawBonus: 1,
    rarity: 'legendary',
    category: '通用',
  },

  tai_xu: {
    id: 'tai_xu',
    name: '太虚佩',
    desc: '每场战斗首回合真元 +1，首回合多抽 1 张。',
    trigger: 'combatStart',
    energyBonus: 1,
    drawBonus: 1,
    rarity: 'epic',
    category: '通用',
  },

  qiang_gu: {
    id: 'qiang_gu',
    name: '强骨玉',
    desc: '生命上限 +10。',
    trigger: 'passive',
    hpBonus: 10,
    rarity: 'rare',
    category: '通用',
  },

  xue_yu: {
    id: 'xue_yu',
    name: '血玉',
    desc: '每场战斗胜利后回复 5 点生命。',
    trigger: 'passive',
    healOnWin: 5,
    rarity: 'rare',
    category: '通用',
  },

  shi_qi: {
    id: 'shi_qi',
    name: '食气丹',
    desc: '真元上限 +1。',
    trigger: 'passive',
    energyBonus: 1,
    rarity: 'legendary',
    category: '通用',
  },

  tian_yuan_bao_lian: {
    id: 'tian_yuan_bao_lian',
    name: '天元宝莲',
    desc: '真元上限 +1。',
    trigger: 'passive',
    energyBonus: 1,
    rarity: 'legendary',
    category: '通用',
  },

  ren_zu_zhuan_2: {
    id: 'ren_zu_zhuan_2',
    name: '人祖转-卷2',
    desc: '每场战斗首回合，真元 +1。',
    trigger: 'combatStart',
    energyBonus: 1,
    rarity: 'rare',
    category: '通用',
  },

  ren_zu_zhuan_3: {
    id: 'ren_zu_zhuan_3',
    name: '人祖转-卷3',
    desc: '每回合开始时，多抽 1 张牌。',
    trigger: 'turnStart',
    drawBonus: 1,
    rarity: 'rare',
    category: '通用',
  },

  guang_yin: {
    id: 'guang_yin',
    name: '光阴镜',
    desc: '每场战斗首回合，多抽 1 张牌。',
    trigger: 'combatStart',
    drawBonus: 1,
    rarity: 'rare',
    category: '通用',
  },

  xuan_tie: {
    id: 'xuan_tie',
    name: '玄铁甲',
    desc: '每回合开始时获得 2 真气。',
    trigger: 'turnStart',
    blockOnTurn: 2,
    rarity: 'rare',
    category: '通用',
  },

  wu_xing: {
    id: 'wu_xing',
    name: '五行旗',
    desc: '每回合开始时，获得 2 真气护盾。',
    trigger: 'turnStart',
    blockOnTurn: 2,
    rarity: 'rare',
    category: '通用',
  },

  hun_jing: {
    id: 'hun_jing',
    name: '魂精石',
    desc: '战斗胜利额外获得 8 元石。',
    trigger: 'passive',
    rarity: 'rare',
    category: '通用',
  },

  // ═══════════════════════════════════════════
  // 力道专属至宝
  // ═══════════════════════════════════════════

  li_dao_quan_tao: {
    id: 'li_dao_quan_tao',
    name: '拳套',
    desc: '力道蛊虫打出时，额外造成 2 点伤害。',
    trigger: 'passive',
    schoolDamageOnPlay: 2,
    rarity: 'rare',
    school: '力道',
    category: '流派专属',
  },

  li_dao_zhan_gu: {
    id: 'li_dao_zhan_gu',
    name: '战鼓',
    desc: '力道蛊虫杀招联动时，额外获得 2 真气。',
    trigger: 'passive',
    schoolBlockOnCombo: 2,
    rarity: 'rare',
    school: '力道',
    category: '流派专属',
  },

  li_dao_jing_shi: {
    id: 'li_dao_jing_shi',
    name: '精石',
    desc: '每打出 3 张力道蛊虫后，下一张力道蛊虫真元 -1。',
    trigger: 'passive',
    schoolEnergyDiscount: 1,
    rarity: 'legendary',
    school: '力道',
    category: '流派专属',
  },

  li_dao_xue_yin: {
    id: 'li_dao_xue_yin',
    name: '血印',
    desc: '力道蛊虫打出时，回复 1 点生命。',
    trigger: 'passive',
    schoolHealOnPlay: 1,
    rarity: 'rare',
    school: '力道',
    category: '流派专属',
  },

  li_dao_po_jia: {
    id: 'li_dao_po_jia',
    name: '破甲锥',
    desc: '力道蛊虫伤害 +30%。',
    trigger: 'passive',
    schoolAttackBonus: 30,
    rarity: 'epic',
    school: '力道',
    category: '流派专属',
  },

  // ═══════════════════════════════════════════
  // 智道专属至宝
  // ═══════════════════════════════════════════

  zhi_dao_tian_yuan: {
    id: 'zhi_dao_tian_yuan',
    name: '天元盘',
    desc: '智道蛊虫打出时，额外抽 1 张牌。',
    trigger: 'passive',
    schoolDrawBonus: 1,
    rarity: 'epic',
    school: '智道',
    category: '流派专属',
  },

  zhi_dao_xing_pan: {
    id: 'zhi_dao_xing_pan',
    name: '星盘',
    desc: '每打出 3 张智道蛊虫后，下一张智道蛊虫真元 -1。',
    trigger: 'passive',
    schoolEnergyDiscount: 1,
    rarity: 'legendary',
    school: '智道',
    category: '流派专属',
  },

  zhi_dao_tui_yan: {
    id: 'zhi_dao_tui_yan',
    name: '推演符',
    desc: '智道蛊虫打出时，额外造成 2 点伤害。',
    trigger: 'passive',
    schoolDamageOnPlay: 2,
    rarity: 'rare',
    school: '智道',
    category: '流派专属',
  },

  zhi_dao_xian_ji: {
    id: 'zhi_dao_xian_ji',
    name: '先机镜',
    desc: '智道蛊虫杀招联动时，额外获得 2 真气。',
    trigger: 'passive',
    schoolBlockOnCombo: 2,
    rarity: 'rare',
    school: '智道',
    category: '流派专属',
  },

  zhi_dao_dong_cha: {
    id: 'zhi_dao_dong_cha',
    name: '智道洞察眼',
    desc: '智道蛊虫打出时，回复 1 点生命。',
    trigger: 'passive',
    schoolHealOnPlay: 1,
    rarity: 'rare',
    school: '智道',
    category: '流派专属',
  },

  // ═══════════════════════════════════════════
  // 炼道专属至宝
  // ═══════════════════════════════════════════

  lian_dao_ding_lu: {
    id: 'lian_dao_ding_lu',
    name: '鼎炉',
    desc: '炼道蛊虫杀招联动时，额外获得 3 真气。',
    trigger: 'passive',
    schoolBlockOnCombo: 3,
    rarity: 'epic',
    school: '炼道',
    category: '流派专属',
  },

  lian_dao_jing_tie: {
    id: 'lian_dao_jing_tie',
    name: '精铁',
    desc: '炼道蛊虫真气护盾 +50%。',
    trigger: 'passive',
    schoolDefendBonus: 50,
    rarity: 'epic',
    school: '炼道',
    category: '流派专属',
  },

  lian_dao_hui_chun: {
    id: 'lian_dao_hui_chun',
    name: '回春炉',
    desc: '炼道蛊虫打出时，回复 2 点生命。',
    trigger: 'passive',
    schoolHealOnPlay: 2,
    rarity: 'rare',
    school: '炼道',
    category: '流派专属',
  },

  lian_dao_sheng_qi: {
    id: 'lian_dao_sheng_qi',
    name: '省气符',
    desc: '每打出 3 张炼道蛊虫后，下一张炼道蛊虫真元 -1。',
    trigger: 'passive',
    schoolEnergyDiscount: 1,
    rarity: 'legendary',
    school: '炼道',
    category: '流派专属',
  },

  lian_dao_bu_huo: {
    id: 'lian_dao_bu_huo',
    name: '补火石',
    desc: '炼道蛊虫打出时，额外造成 2 点伤害。',
    trigger: 'passive',
    schoolDamageOnPlay: 2,
    rarity: 'rare',
    school: '炼道',
    category: '流派专属',
  },

  // ═══════════════════════════════════════════
  // 血道专属至宝
  // ═══════════════════════════════════════════

  xue_dao_xue_chi: {
    id: 'xue_dao_xue_chi',
    name: '血池',
    desc: '血道蛊虫打出时，回复 2 点生命。',
    trigger: 'passive',
    schoolHealOnPlay: 2,
    rarity: 'rare',
    school: '血道',
    category: '流派专属',
  },

  xue_dao_du_nang: {
    id: 'xue_dao_du_nang',
    name: '毒囊',
    desc: '血道蛊虫伤害 +30%。',
    trigger: 'passive',
    schoolAttackBonus: 30,
    rarity: 'epic',
    school: '血道',
    category: '流派专属',
  },

  xue_dao_xue_qi: {
    id: 'xue_dao_xue_qi',
    name: '血气幡',
    desc: '血道蛊虫杀招联动时，额外造成 3 点伤害。',
    trigger: 'passive',
    schoolDamageOnPlay: 3,
    rarity: 'rare',
    school: '血道',
    category: '流派专属',
  },

  xue_dao_xi_jing: {
    id: 'xue_dao_xi_jing',
    name: '吸精蛊器',
    desc: '每打出 3 张血道蛊虫后，下一张血道蛊虫真元 -1。',
    trigger: 'passive',
    schoolEnergyDiscount: 1,
    rarity: 'legendary',
    school: '血道',
    category: '流派专属',
  },

  xue_dao_gu_zhu: {
    id: 'xue_dao_gu_zhu',
    name: '骨珠',
    desc: '血道蛊虫杀招联动时，额外获得 2 真气。',
    trigger: 'passive',
    schoolBlockOnCombo: 2,
    rarity: 'rare',
    school: '血道',
    category: '流派专属',
  },

  // ═══════════════════════════════════════════
  // 食道专属至宝
  // ═══════════════════════════════════════════

  shi_dao_shi_ding: {
    id: 'shi_dao_shi_ding',
    name: '食鼎',
    desc: '食道蛊虫打出时，回复 2 点生命。',
    trigger: 'passive',
    schoolHealOnPlay: 2,
    rarity: 'rare',
    school: '食道',
    category: '流派专属',
  },

  shi_dao_ling_suan: {
    id: 'shi_dao_ling_suan',
    name: '灵蒜',
    desc: '食道蛊虫真气护盾 +50%。',
    trigger: 'passive',
    schoolDefendBonus: 50,
    rarity: 'epic',
    school: '食道',
    category: '流派专属',
  },

  shi_dao_xian_ji: {
    id: 'shi_dao_xian_ji',
    name: '仙肌玉',
    desc: '食道蛊虫杀招联动时，额外获得 2 真气。',
    trigger: 'passive',
    schoolBlockOnCombo: 2,
    rarity: 'rare',
    school: '食道',
    category: '流派专属',
  },

  shi_dao_bao_shi: {
    id: 'shi_dao_bao_shi',
    name: '饱食符',
    desc: '每打出 3 张食道蛊虫后，下一张食道蛊虫真元 -1。',
    trigger: 'passive',
    schoolEnergyDiscount: 1,
    rarity: 'legendary',
    school: '食道',
    category: '流派专属',
  },

  shi_dao_mei_wei: {
    id: 'shi_dao_mei_wei',
    name: '美味盒',
    desc: '食道蛊虫打出时，额外抽 1 张牌。',
    trigger: 'passive',
    schoolDrawBonus: 1,
    rarity: 'epic',
    school: '食道',
    category: '流派专属',
  },

  // ═══════════════════════════════════════════
  // 变化道专属至宝
  // ═══════════════════════════════════════════

  bian_hua_bian_huan: {
    id: 'bian_hua_bian_huan',
    name: '变幻珠',
    desc: '变化道蛊虫打出时，额外抽 1 张牌。',
    trigger: 'passive',
    schoolDrawBonus: 1,
    rarity: 'epic',
    school: '变化道',
    category: '流派专属',
  },

  bian_hua_wu_se: {
    id: 'bian_hua_wu_se',
    name: '五色石',
    desc: '变化道蛊虫伤害 +30%。',
    trigger: 'passive',
    schoolAttackBonus: 30,
    rarity: 'epic',
    school: '变化道',
    category: '流派专属',
  },

  bian_hua_xu_mo: {
    id: 'bian_hua_xu_mo',
    name: '虚墨',
    desc: '每打出 3 张变化道蛊虫后，下一张变化道蛊虫真元 -1。',
    trigger: 'passive',
    schoolEnergyDiscount: 1,
    rarity: 'legendary',
    school: '变化道',
    category: '流派专属',
  },

  bian_hua_ling_fu: {
    id: 'bian_hua_ling_fu',
    name: '灵符',
    desc: '变化道蛊虫杀招联动时，额外获得 2 真气。',
    trigger: 'passive',
    schoolBlockOnCombo: 2,
    rarity: 'rare',
    school: '变化道',
    category: '流派专属',
  },

  bian_hua_wu_hen: {
    id: 'bian_hua_wu_hen',
    name: '无痕衣',
    desc: '变化道蛊虫打出时，回复 1 点生命。',
    trigger: 'passive',
    schoolHealOnPlay: 1,
    rarity: 'rare',
    school: '变化道',
    category: '流派专属',
  },
};
