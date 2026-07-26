import type { KillerMove } from '../game/types';

// 仙道杀招（主动终极技）定义表。
// 花费均为「仙元」(immortal essence)，与真元完全独立；仙元每场战斗开始恢复满。
// upgrade 为「每升 1 转」的主数值成长增量（按 (转数-1) 累加）。

export const KILLER_MOVE_DEFS: Record<string, KillerMove> = {
  wan_wo: {
    id: 'wan_wo',
    name: '万我',
    desc: '奴力合流：重演本回合打出的全部【力道】蛊虫效果一次；额外造成 重演次数×2 点伤害并获等量护盾。若本回合未出力道蛊，则力道虚影冲锋（伤害 8 + 力量×2，获等量护盾）。',
    cost: 3,
    charges: 1,
    effect: { kind: 'replaySchool', school: '力道', bonusPerReplay: 2, fallbackDamage: 8, fallbackBlock: 8 },
    upgrade: { fallbackDamage: 3 }, // 每升 1 转 基础伤害 +3
  },

  ni_liu_he: {
    id: 'ni_liu_he',
    name: '逆流河',
    desc: '封印敌人下一次行动，并将其攻势逆反为伤害（无视真气），造成 1.0× 当前意图伤害并令其易伤 1。',
    cost: 2,
    charges: 1,
    effect: { kind: 'reflectIntent', mult: 1, vuln: 1, seal: true },
    upgrade: { mult: 0.25, vuln: 1 }, // 反噬倍率 +0.25/转（上限在区间内自然收敛）
  },

  luo_ying: {
    id: 'luo_ying',
    name: '落英缤纷',
    desc: '木道绝技：3 段落英攻击，每段 4（含力量/攻击增益）；削去敌人 3 点攻击增益（atkDown）并施加流血 3。',
    cost: 2,
    charges: 1,
    chg6: true, // 转数 ≥6 时每场额外 +1 充能
    effect: { kind: 'multiAttack', hits: 3, value: 4, powerDrain: 3, bleed: 3 },
    upgrade: { hits: 1, bleed: 1 }, // 每升 1 转 多 1 段、流血 +1（段数上限 5）
  },

  zhao_zai: {
    id: 'zhao_zai',
    name: '招灾',
    desc: '运道绝技：将敌人攻势逆反为灾劫（无视真气）。若其意图为攻击，造成 1.0× 意图伤害；否则造成 12 点固定灾劫。自身获得 1 点真气。',
    cost: 2,
    charges: 1,
    effect: { kind: 'reflectIntent', mult: 1, fixedIfNonAttack: 12, selfBlock: 1 },
    upgrade: { fixedIfNonAttack: 3 }, // 非攻击意图的反噬固定伤害 +3/转
  },

  lei_shen_zi: {
    id: 'lei_shen_zi',
    name: '雷神子',
    desc: '凶雷分身：召雷造成 14 点伤害，随后自爆追加 8 点伤害；回合末获得 6 点真气护盾。',
    cost: 3,
    charges: 1,
    chg6: true, // 转数 ≥6 时每场额外 +1 充能
    effect: { kind: 'summon', value: 14, bonus: 8, block: 6 },
    upgrade: { value: 4, bonus: 2 }, // 每升 1 转 召雷 +4、自爆 +2
  },

  wu_shuang: {
    id: 'wu_shuang',
    name: '无双偃月斩',
    desc: '星道绝技：青月斩造成 20 点伤害，其中 50% 穿透真气；破甲（清空敌人真气）并令其易伤 2。',
    cost: 4,
    charges: 1,
    effect: { kind: 'bigStrike', value: 20, pierceShield: 0.5, vuln: 2, clearShield: true },
    upgrade: { value: 4, pierceShield: 0.1 }, // 每升 1 转 伤害 +4、穿透 +10%（上限 100%）
  },

  jian_mian: {
    id: 'jian_mian',
    name: '见面曾相识',
    desc: '态度·智道：令敌人「忘记」——削减其 1 点真气，并使其下一次行动伤害 -50%。',
    cost: 2,
    charges: 1,
    effect: { kind: 'amnesia', attackBuffClear: true, shieldDrain: 1, nextIntentMult: 0.5 },
    upgrade: {},
  },

  xing_lan: {
    id: 'xing_lan',
    name: '星澜巨柱',
    desc: '星道绝技：直线星光巨柱，对敌人造成 16 点伤害，并使其眩晕（跳过下一次行动）。',
    cost: 3,
    charges: 1,
    effect: { kind: 'bigStrike', value: 16, stun: true },
    upgrade: { value: 4 }, // 每升 1 转 伤害 +4
  },
};

export const KILLER_MOVE_POOL: KillerMove[] = Object.values(KILLER_MOVE_DEFS);

export function getKillerMove(id: string): KillerMove | undefined {
  return KILLER_MOVE_DEFS[id];
}
