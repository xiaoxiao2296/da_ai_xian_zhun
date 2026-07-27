import type { Player, Relic, School, Perk, LevelUpOption } from '../game/types';
import { KILLER_MOVE_DEFS } from './killerMoves';
import { SETTINGS } from './settings';

// ===== 通用突破（不绑定流派）=====
export const GENERIC_PERKS: Perk[] = [
  { id: 'perk_hp', name: '肉身突破', desc: '最大生命 +14，并立即回复 14 点生命。', effect: { kind: 'maxHp', value: 14 } },
  { id: 'perk_energy', name: '真元突破', desc: '每回合开始真元 +1（永久）。', effect: { kind: 'energy', value: 1 } },
  { id: 'perk_power', name: '力之杀招', desc: '每场战斗开始获得 力量+2，本场所有攻击额外 +2 伤害。', effect: { kind: 'power', value: 2 } },
  { id: 'perk_block', name: '护身杀招', desc: '每回合开始获得 真气+3。', effect: { kind: 'block', value: 3 } },
  { id: 'perk_draw', name: '灵思突破', desc: '每回合额外抽 1 张蛊虫。', effect: { kind: 'draw', value: 1 } },
  { id: 'perk_heal', name: '生机突破', desc: '每场战斗胜利回复 8 点生命。', effect: { kind: 'healOnWin', value: 8 } },
];

// ===== 流派杀招（按主角主流流派动态给出，确保与牌组相关）=====
export const KILLMOVE_PERKS: Record<School, Perk> = {
  力道: { id: 'km_lidao', name: '力道·杀招', desc: '打出【力道】蛊虫时额外造成 3 点伤害。', effect: { kind: 'killmove', school: '力道', mode: 'damage', value: 3 } },
  智道: { id: 'km_zhidao', name: '智道·杀招', desc: '打出【智道】蛊虫时额外抽 1 张蛊虫。', effect: { kind: 'killmove', school: '智道', mode: 'draw', value: 1 } },
  炼道: { id: 'km_liandao', name: '炼道·杀招', desc: '打出【炼道】蛊虫时回复 4 点生命。', effect: { kind: 'killmove', school: '炼道', mode: 'heal', value: 4 } },
  血道: { id: 'km_xuedao', name: '血道·杀招', desc: '打出【血道】蛊虫时额外造成 3 点伤害。', effect: { kind: 'killmove', school: '血道', mode: 'damage', value: 3 } },
  食道: { id: 'km_shidao', name: '食道·杀招', desc: '打出【食道】蛊虫时获得 3 点真气（杀招联动时）。', effect: { kind: 'killmove', school: '食道', mode: 'block', value: 3 } },
  变化道: { id: 'km_bianhuadao', name: '变化道·杀招', desc: '打出【变化道】蛊虫时额外抽 1 张蛊虫。', effect: { kind: 'killmove', school: '变化道', mode: 'draw', value: 1 } },
};

export const PERK_DEFS: Record<string, Perk> = (() => {
  const m: Record<string, Perk> = {};
  for (const p of [...GENERIC_PERKS, ...Object.values(KILLMOVE_PERKS)]) m[p.id] = p;
  return m;
})();

// 应用一次突破到玩家（返回新对象，不修改入参）
export function applyPerk(player: Player, perk: Perk): Player {
  const e = perk.effect;
  const next: Player = { ...player, perks: [...(player.perks ?? []), perk.id] };
  if (e.kind === 'maxHp') {
    next.maxHp = player.maxHp + e.value;
    next.hp = Math.min(next.maxHp, player.hp + e.value);
  } else if (e.kind === 'energy') {
    next.baseEnergy = player.baseEnergy + e.value;
  }
  return next;
}

// 生成本次突破的 3 选 1：从配置池中抽取该转数许可的选项。
// 池中 ID 可以是被动突破（PERK_DEFS 内）或仙道杀招（KILLER_MOVE_DEFS 内）。
export function rollLevelUpOptions(player: Player, takenKillers: string[], level: number = player.level): LevelUpOption[] {
  const usedPerkIds = new Set(player.perks ?? []);
  // 读取该转数的配置池（key 为转数字符串，如 "2"）
  const pool = (SETTINGS.breakthroughRewards?.[String(level)] ?? []).slice();
  if (pool.length === 0) return [];

  // 过滤：已拿过的突破/仙道杀招不得重复出现
  const available = pool.filter((id) => {
    if (PERK_DEFS[id]) return !usedPerkIds.has(id);
    if (KILLER_MOVE_DEFS[id]) return !takenKillers.includes(id);
    return false; // 未知ID跳过
  });

  // 打乱后取前 3 个
  const picked = shuffleArr(available).slice(0, 3);
  const options: LevelUpOption[] = [];
  for (const id of picked) {
    const perk = PERK_DEFS[id];
    if (perk) { options.push({ kind: 'perk', perk }); continue; }
    const km = KILLER_MOVE_DEFS[id];
    if (km) { options.push({ kind: 'killer', move: km }); }
  }
  return options;
}

// 把已获突破转换为战斗内生效的至宝，复用至宝逻辑，无需新增战斗分支
export function perkRelics(player: Player): Relic[] {
  let blockOnTurn = 0;
  let drawBonus = 0;
  let healOnWin = 0;
  const schoolMap: Partial<Record<School, {
    schoolDamageOnPlay?: number;
    schoolHealOnPlay?: number;
    schoolDrawBonus?: number;
    schoolBlockOnCombo?: number;
  }>> = {};
  for (const id of player.perks ?? []) {
    const perk = PERK_DEFS[id];
    if (!perk) continue;
    const e = perk.effect;
    if (e.kind === 'block') blockOnTurn += e.value;
    else if (e.kind === 'draw') drawBonus += e.value;
    else if (e.kind === 'healOnWin') healOnWin += e.value;
    else if (e.kind === 'killmove') {
      const t = schoolMap[e.school] ?? {};
      if (e.mode === 'damage') t.schoolDamageOnPlay = (t.schoolDamageOnPlay ?? 0) + e.value;
      else if (e.mode === 'heal') t.schoolHealOnPlay = (t.schoolHealOnPlay ?? 0) + e.value;
      else if (e.mode === 'draw') t.schoolDrawBonus = (t.schoolDrawBonus ?? 0) + e.value;
      else if (e.mode === 'block') t.schoolBlockOnCombo = (t.schoolBlockOnCombo ?? 0) + e.value;
      schoolMap[e.school] = t;
    }
  }
  const out: Relic[] = [];
  if (blockOnTurn > 0 || drawBonus > 0 || healOnWin > 0) {
    out.push({
      id: 'perk_buff', name: '突破·增益', desc: '突破所得增益', trigger: 'turnStart', rarity: 'rare',
      blockOnTurn: blockOnTurn || undefined,
      drawBonus: drawBonus || undefined,
      healOnWin: healOnWin || undefined,
    });
  }
  for (const school of Object.keys(schoolMap) as School[]) {
    out.push({
      id: `perk_km_${school}`, name: '突破·杀招', desc: '突破所得杀招', trigger: 'passive', rarity: 'rare', school,
      ...schoolMap[school],
    });
  }
  return out;
}

// 突破提供的本场力量（在 startCombat 中并入 power）
export function perkPower(player: Player): number {
  let pw = 0;
  for (const id of player.perks ?? []) {
    const perk = PERK_DEFS[id];
    if (perk && perk.effect.kind === 'power') pw += perk.effect.value;
  }
  return pw;
}

// 突破提供的战斗胜利回血
export function perkHealOnWin(player: Player): number {
  let h = 0;
  for (const id of player.perks ?? []) {
    const perk = PERK_DEFS[id];
    if (perk && perk.effect.kind === 'healOnWin') h += perk.effect.value;
  }
  return h;
}

function shuffleArr<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
