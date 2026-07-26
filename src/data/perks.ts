import type { Player, Relic, School, Perk, LevelUpOption } from '../game/types';
import { KILLER_MOVE_POOL } from './killerMoves';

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

// 主角主流流派（牌组中出现最多的流派），用于给出相关杀招
function dominantSchool(player: Player): School | null {
  const counts: Partial<Record<School, number>> = {};
  for (const c of player.deck ?? []) counts[c.school] = (counts[c.school] ?? 0) + 1;
  let best: School | null = null;
  let bestN = 0;
  for (const k of Object.keys(counts) as School[]) {
    const n = counts[k] ?? 0;
    if (n > bestN) { bestN = n; best = k; }
  }
  return best;
}

// 生成本次突破的 3 选 1：保证至少 1 个仙道杀招（主动终极技），
// 其余补齐主流流派被动杀招 + 随机通用突破。takenKillers 用于仙道杀招唯一性约束。
export function rollLevelUpOptions(player: Player, takenKillers: string[]): LevelUpOption[] {
  const dom = dominantSchool(player);
  const killPerk = dom ? KILLMOVE_PERKS[dom] : undefined;
  const usedPerkIds = new Set(player.perks ?? []);
  const killerPool = KILLER_MOVE_POOL.filter((m) => !takenKillers.includes(m.id));
  const options: LevelUpOption[] = [];

  // 1) 保证至少 1 个仙道杀招（若仍可获取）
  if (killerPool.length) {
    const pick = killerPool[Math.floor(Math.random() * killerPool.length)];
    options.push({ kind: 'killer', move: pick });
  }
  // 2) 主流流派被动杀招
  if (killPerk && !usedPerkIds.has(killPerk.id)) options.push({ kind: 'perk', perk: killPerk });
  // 3) 随机通用突破补足至 3 个
  const genPool = shuffleArr(GENERIC_PERKS.filter((p) => !usedPerkIds.has(p.id)));
  while (options.length < 3 && genPool.length) {
    options.push({ kind: 'perk', perk: genPool.shift()! });
  }
  // 4) 仍不足则用其余仙道杀招补足
  while (options.length < 3) {
    const extra = killerPool.filter((m) => !options.some((o) => o.kind === 'killer' && o.move.id === m.id));
    if (!extra.length) break;
    options.push({ kind: 'killer', move: extra[Math.floor(Math.random() * extra.length)] });
  }
  return options.slice(0, 3);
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
