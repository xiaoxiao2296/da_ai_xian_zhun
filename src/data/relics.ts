import type { Relic } from '../game/types';

// ===== 至宝（遗物）配置 =====
// 分类：通用至宝（全流派生效） vs 流派专属至宝（仅该流派卡牌触发额外效果）
// 稀有度数值框架：common=基础值, uncommon≈1.4x, rare≈1.8x, epic≈2.4x, legendary≈3.2x
// 可锻造至宝的初始稀有度≤史诗，maxRarity 定义上限

export const RELIC_DEFS: Record<string, Relic> = {

  // ═══════════════════════════════════════════
  // 通用至宝（通用，全流派生效）
  // ═══════════════════════════════════════════

  // —— 仙蛊类至宝（唯一、不可锻造）——
  ren_zu_zhuan_1: {
    id: 'ren_zu_zhuan_1', name: '人祖转-残卷1', desc: '每场战斗首回合真元 +1，首回合多抽 1 张。',
    trigger: 'combatStart', energyBonus: 1, drawBonus: 1,
    rarity: 'legendary', isImmortal: true, category: '通用',
  },
  tai_xu: {
    id: 'tai_xu', name: '太虚佩', desc: '【仙】每场战斗首回合真元 +1，首回合多抽 1 张。',
    trigger: 'combatStart', energyBonus: 1, drawBonus: 1,
    rarity: 'legendary', isImmortal: true, category: '通用',
  },

  // —— 生命类通用至宝 ——
  qiang_gu: {
    id: 'qiang_gu', name: '强骨玉', desc: '生命上限 +10。',
    trigger: 'passive', hpBonus: 10,
    rarity: 'common', maxRarity: 'epic', forgeCost: 40, category: '通用',
  },
  xue_yu: {
    id: 'xue_yu', name: '血玉', desc: '每场战斗胜利后回复 5 点生命。',
    trigger: 'passive', healOnWin: 5,
    rarity: 'common', maxRarity: 'rare', forgeCost: 40, category: '通用',
  },

  // —— 能量类通用至宝 ——
  shi_qi: {
    id: 'shi_qi', name: '食气丹', desc: '每回合真元 +1（常驻）。',
    trigger: 'passive', energyBonus: 1,
    rarity: 'uncommon', maxRarity: 'legendary', forgeCost: 55, category: '通用',
  },
  ling_po: {
    id: 'ling_po', name: '灵珀', desc: '真元 +1（常驻）。',
    trigger: 'passive', energyBonus: 1,
    rarity: 'rare', maxRarity: 'legendary', forgeCost: 70, category: '通用',
  },
  chun_qiu_chan_relic: {
    id: 'chun_qiu_chan_relic', name: '《春秋蝉》残片', desc: '每场战斗首回合，真元 +1。',
    trigger: 'combatStart', energyBonus: 1,
    rarity: 'rare', category: '通用',
  },

  // —— 抽牌类通用至宝 ——
  ding_xian_you_relic: {
    id: 'ding_xian_you_relic', name: '《定仙游》拓本', desc: '每回合开始时，多抽 1 张牌。',
    trigger: 'turnStart', drawBonus: 1,
    rarity: 'uncommon', maxRarity: 'epic', forgeCost: 50, category: '通用',
  },
  guang_yin: {
    id: 'guang_yin', name: '光阴镜', desc: '每场战斗首回合，多抽 1 张牌。',
    trigger: 'combatStart', drawBonus: 1,
    rarity: 'uncommon', maxRarity: 'rare', forgeCost: 45, category: '通用',
  },

  // —— 真气/护盾类通用至宝 ——
  xuan_tie: {
    id: 'xuan_tie', name: '玄铁甲', desc: '每回合开始时获得 2 真气。',
    trigger: 'turnStart', blockOnTurn: 2,
    rarity: 'common', maxRarity: 'epic', forgeCost: 40, category: '通用',
  },
  wu_xing: {
    id: 'wu_xing', name: '五行旗', desc: '每回合开始时，获得 2 真气护盾。',
    trigger: 'turnStart', blockOnTurn: 2,
    rarity: 'uncommon', maxRarity: 'epic', forgeCost: 50, category: '通用',
  },

  // —— 资源类通用至宝 ——
  hun_jing: {
    id: 'hun_jing', name: '魂精石', desc: '战斗胜利额外获得 8 元石。',
    trigger: 'passive',
    rarity: 'uncommon', maxRarity: 'rare', forgeCost: 45, category: '通用',
  },

  // ═══════════════════════════════════════════
  // 力道专属至宝（攻击向强化）
  // ═══════════════════════════════════════════

  li_dao_quan_tao: {
    id: 'li_dao_quan_tao', name: '力道拳套', desc: '力道蛊虫打出时，额外造成 2 点伤害。',
    trigger: 'passive', schoolDamageOnPlay: 2,
    rarity: 'common', maxRarity: 'epic', forgeCost: 40,
    school: '力道', category: '流派专属',
  },
  li_dao_zhan_gu: {
    id: 'li_dao_zhan_gu', name: '力道战鼓', desc: '力道蛊虫杀招联动时，额外获得 2 真气。',
    trigger: 'passive', schoolBlockOnCombo: 2,
    rarity: 'uncommon', maxRarity: 'epic', forgeCost: 50,
    school: '力道', category: '流派专属',
  },
  li_dao_jing_shi: {
    id: 'li_dao_jing_shi', name: '力道精石', desc: '力道蛊虫真元消耗 -1。',
    trigger: 'passive', schoolEnergyDiscount: 1,
    rarity: 'rare', maxRarity: 'legendary', forgeCost: 65,
    school: '力道', category: '流派专属',
  },
  li_dao_xue_yin: {
    id: 'li_dao_xue_yin', name: '力道血印', desc: '力道蛊虫打出时，回复 1 点生命。',
    trigger: 'passive', schoolHealOnPlay: 1,
    rarity: 'uncommon', maxRarity: 'rare', forgeCost: 45,
    school: '力道', category: '流派专属',
  },
  li_dao_po_jia: {
    id: 'li_dao_po_jia', name: '力道破甲锥', desc: '力道蛊虫伤害 +30%。',
    trigger: 'passive', schoolAttackBonus: 30,
    rarity: 'epic', maxRarity: 'legendary', forgeCost: 80,
    school: '力道', category: '流派专属',
  },

  // ═══════════════════════════════════════════
  // 智道专属至宝（抽牌/控场强化）
  // ═══════════════════════════════════════════

  zhi_dao_tian_yuan: {
    id: 'zhi_dao_tian_yuan', name: '智道天元盘', desc: '智道蛊虫打出时，额外抽 1 张牌。',
    trigger: 'passive', schoolDrawBonus: 1,
    rarity: 'rare', maxRarity: 'legendary', forgeCost: 65,
    school: '智道', category: '流派专属',
  },
  zhi_dao_xing_pan: {
    id: 'zhi_dao_xing_pan', name: '智道星盘', desc: '智道蛊虫真元消耗 -1。',
    trigger: 'passive', schoolEnergyDiscount: 1,
    rarity: 'uncommon', maxRarity: 'epic', forgeCost: 55,
    school: '智道', category: '流派专属',
  },
  zhi_dao_tui_yan: {
    id: 'zhi_dao_tui_yan', name: '智道推演符', desc: '智道蛊虫打出时，额外造成 2 点伤害。',
    trigger: 'passive', schoolDamageOnPlay: 2,
    rarity: 'common', maxRarity: 'rare', forgeCost: 40,
    school: '智道', category: '流派专属',
  },
  zhi_dao_xian_ji: {
    id: 'zhi_dao_xian_ji', name: '智道先机镜', desc: '智道蛊虫杀招联动时，额外获得 2 真气。',
    trigger: 'passive', schoolBlockOnCombo: 2,
    rarity: 'uncommon', maxRarity: 'epic', forgeCost: 50,
    school: '智道', category: '流派专属',
  },
  zhi_dao_dong_cha: {
    id: 'zhi_dao_dong_cha', name: '智道洞察眼', desc: '智道蛊虫打出时，回复 1 点生命。',
    trigger: 'passive', schoolHealOnPlay: 1,
    rarity: 'uncommon', maxRarity: 'rare', forgeCost: 45,
    school: '智道', category: '流派专属',
  },

  // ═══════════════════════════════════════════
  // 炼道专属至宝（防御/强化向）
  // ═══════════════════════════════════════════

  lian_dao_ding_lu: {
    id: 'lian_dao_ding_lu', name: '炼道鼎炉', desc: '炼道蛊虫杀招联动时，额外获得 3 真气。',
    trigger: 'passive', schoolBlockOnCombo: 3,
    rarity: 'common', maxRarity: 'epic', forgeCost: 40,
    school: '炼道', category: '流派专属',
  },
  lian_dao_jing_tie: {
    id: 'lian_dao_jing_tie', name: '炼道精铁', desc: '炼道蛊虫真气护盾 +50%。',
    trigger: 'passive', schoolDefendBonus: 50,
    rarity: 'rare', maxRarity: 'legendary', forgeCost: 65,
    school: '炼道', category: '流派专属',
  },
  lian_dao_hui_chun: {
    id: 'lian_dao_hui_chun', name: '炼道回春炉', desc: '炼道蛊虫打出时，回复 2 点生命。',
    trigger: 'passive', schoolHealOnPlay: 2,
    rarity: 'uncommon', maxRarity: 'epic', forgeCost: 55,
    school: '炼道', category: '流派专属',
  },
  lian_dao_sheng_qi: {
    id: 'lian_dao_sheng_qi', name: '炼道省气符', desc: '炼道蛊虫真元消耗 -1。',
    trigger: 'passive', schoolEnergyDiscount: 1,
    rarity: 'uncommon', maxRarity: 'rare', forgeCost: 45,
    school: '炼道', category: '流派专属',
  },
  lian_dao_bu_huo: {
    id: 'lian_dao_bu_huo', name: '炼道补火石', desc: '炼道蛊虫打出时，额外造成 2 点伤害。',
    trigger: 'passive', schoolDamageOnPlay: 2,
    rarity: 'common', maxRarity: 'rare', forgeCost: 40,
    school: '炼道', category: '流派专属',
  },

  // ═══════════════════════════════════════════
  // 血道专属至宝（毒/吸血强化）
  // ═══════════════════════════════════════════

  xue_dao_xue_chi: {
    id: 'xue_dao_xue_chi', name: '血道血池', desc: '血道蛊虫打出时，回复 2 点生命。',
    trigger: 'passive', schoolHealOnPlay: 2,
    rarity: 'common', maxRarity: 'epic', forgeCost: 45,
    school: '血道', category: '流派专属',
  },
  xue_dao_du_nang: {
    id: 'xue_dao_du_nang', name: '血道毒囊', desc: '血道蛊虫伤害 +30%。',
    trigger: 'passive', schoolAttackBonus: 30,
    rarity: 'rare', maxRarity: 'legendary', forgeCost: 65,
    school: '血道', category: '流派专属',
  },
  xue_dao_xue_qi: {
    id: 'xue_dao_xue_qi', name: '血道血气幡', desc: '血道蛊虫杀招联动时，额外造成 3 点伤害。',
    trigger: 'passive', schoolDamageOnPlay: 3,
    rarity: 'uncommon', maxRarity: 'epic', forgeCost: 50,
    school: '血道', category: '流派专属',
  },
  xue_dao_xi_jing: {
    id: 'xue_dao_xi_jing', name: '血道吸精蛊器', desc: '血道蛊虫真元消耗 -1。',
    trigger: 'passive', schoolEnergyDiscount: 1,
    rarity: 'uncommon', maxRarity: 'rare', forgeCost: 45,
    school: '血道', category: '流派专属',
  },
  xue_dao_gu_zhu: {
    id: 'xue_dao_gu_zhu', name: '血道骨珠', desc: '血道蛊虫杀招联动时，额外获得 2 真气。',
    trigger: 'passive', schoolBlockOnCombo: 2,
    rarity: 'common', maxRarity: 'rare', forgeCost: 40,
    school: '血道', category: '流派专属',
  },

  // ═══════════════════════════════════════════
  // 食道专属至宝（资源/续航强化）
  // ═══════════════════════════════════════════

  shi_dao_shi_ding: {
    id: 'shi_dao_shi_ding', name: '食道食鼎', desc: '食道蛊虫打出时，回复 2 点生命。',
    trigger: 'passive', schoolHealOnPlay: 2,
    rarity: 'common', maxRarity: 'epic', forgeCost: 40,
    school: '食道', category: '流派专属',
  },
  shi_dao_ling_suan: {
    id: 'shi_dao_ling_suan', name: '食道灵蒜', desc: '食道蛊虫真气护盾 +50%。',
    trigger: 'passive', schoolDefendBonus: 50,
    rarity: 'uncommon', maxRarity: 'epic', forgeCost: 50,
    school: '食道', category: '流派专属',
  },
  shi_dao_xian_ji: {
    id: 'shi_dao_xian_ji', name: '食道仙肌玉', desc: '食道蛊虫杀招联动时，额外获得 2 真气。',
    trigger: 'passive', schoolBlockOnCombo: 2,
    rarity: 'uncommon', maxRarity: 'rare', forgeCost: 45,
    school: '食道', category: '流派专属',
  },
  shi_dao_bao_shi: {
    id: 'shi_dao_bao_shi', name: '食道饱食符', desc: '食道蛊虫真元消耗 -1。',
    trigger: 'passive', schoolEnergyDiscount: 1,
    rarity: 'rare', maxRarity: 'legendary', forgeCost: 65,
    school: '食道', category: '流派专属',
  },
  shi_dao_mei_wei: {
    id: 'shi_dao_mei_wei', name: '食道美味蛊', desc: '食道蛊虫打出时，额外抽 1 张牌。',
    trigger: 'passive', schoolDrawBonus: 1,
    rarity: 'rare', maxRarity: 'epic', forgeCost: 60,
    school: '食道', category: '流派专属',
  },

  // ═══════════════════════════════════════════
  // 变化道专属至宝（混合输出强化）
  // ═══════════════════════════════════════════

  bian_hua_bian_huan: {
    id: 'bian_hua_bian_huan', name: '变化道变幻珠', desc: '变化道蛊虫打出时，额外抽 1 张牌。',
    trigger: 'passive', schoolDrawBonus: 1,
    rarity: 'uncommon', maxRarity: 'epic', forgeCost: 55,
    school: '变化道', category: '流派专属',
  },
  bian_hua_wu_se: {
    id: 'bian_hua_wu_se', name: '变化道五色石', desc: '变化道蛊虫伤害 +30%。',
    trigger: 'passive', schoolAttackBonus: 30,
    rarity: 'rare', maxRarity: 'legendary', forgeCost: 65,
    school: '变化道', category: '流派专属',
  },
  bian_hua_xu_mo: {
    id: 'bian_hua_xu_mo', name: '变化道虚墨', desc: '变化道蛊虫真元消耗 -1。',
    trigger: 'passive', schoolEnergyDiscount: 1,
    rarity: 'uncommon', maxRarity: 'rare', forgeCost: 45,
    school: '变化道', category: '流派专属',
  },
  bian_hua_ling_fu: {
    id: 'bian_hua_ling_fu', name: '变化道灵符', desc: '变化道蛊虫杀招联动时，额外获得 2 真气。',
    trigger: 'passive', schoolBlockOnCombo: 2,
    rarity: 'common', maxRarity: 'rare', forgeCost: 40,
    school: '变化道', category: '流派专属',
  },
  bian_hua_wu_hen: {
    id: 'bian_hua_wu_hen', name: '变化道无痕衣', desc: '变化道蛊虫打出时，回复 1 点生命。',
    trigger: 'passive', schoolHealOnPlay: 1,
    rarity: 'common', maxRarity: 'epic', forgeCost: 45,
    school: '变化道', category: '流派专属',
  },
};
