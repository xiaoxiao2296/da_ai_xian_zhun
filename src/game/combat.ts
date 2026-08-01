import type { Card, CardDef, Enemy, EnemyDef, Player, KillerEffect, KillerUpgrade, KillerMove } from './types';
import { CARD_DEFS } from '../data/cards';
import { ENEMY_DEFS } from '../data/enemies';
import { SETTINGS } from '../data/settings';
import { perkRelics } from '../data/perks';
import { KILLER_MOVE_DEFS } from '../data/killerMoves';

// ===== 工具 =====
let _uid = 0;
export function uid(prefix = 'c'): string {
  _uid += 1;
  return `${prefix}_${Date.now().toString(36)}_${_uid}`;
}

// 种子随机数生成器 (mulberry32) —— 同种子 → 同序列，战斗可复现
export function createRng(seed: number): () => number {
  return function mulberry32() {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// 字符串 → 正整数哈希（节点 ID → 种子）
export function hashId(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  }
  return h >>> 0;
}

// 随机整数 [0, max)：有 rng 则用 rng，否则 crypto，再降级 Math.random
function randInt(max: number, rng?: () => number): number {
  if (rng) return Math.floor(rng() * max);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] % max;
  }
  return Math.floor(Math.random() * max);
}

export function shuffle<T>(arr: T[], rng?: () => number): T[] {
  const a = [...arr];
  if (rng) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
  } else {
    const randoms = new Uint32Array(a.length);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(randoms);
    }
    for (let i = a.length - 1; i > 0; i--) {
      const j = randoms[i] ? randoms[i] % (i + 1) : Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
  }
  return a;
}

// 伤害：固定值（取消 ±15% 浮动），保留至少 1 点下限避免 0 伤
export function rollDamage(base: number): number {
  return Math.max(1, Math.round(base));
}

// 仙元上限：蛊仙级专属资源，固定基础上限 3；不再随转数提升，仅「仙元突破」突破可额外 +value（见 player.essenceCap）
export function immortalEssenceCap(_level: number): number {
  return 3;
}

// ===== 平衡：难度随章节缩放（借鉴杀戮尖塔层数递增）=====
// 第 1 章为基准，之后敌人伤害/血量逐步提升，保持"每章更吃力"的曲线
export function chapterScale(chapter: number): number {
  return 1 + Math.max(0, chapter - 1) * 0.18; // 章1=1.0, 章2=1.18, 章3=1.36 ...
}
// 敌人血量额外缩放（比伤害更克制，避免拖回合）
export function chapterHpScale(chapter: number): number {
  return 1 + Math.max(0, chapter - 1) * 0.12;
}

// ===== 卡牌实例化 =====
export function instantiateCard(defId: string, upgraded = false): Card {
  const def = CARD_DEFS[defId] as CardDef;
  if (!def) {
    throw new Error(`[combat] instantiateCard: 未知卡牌 defId "${defId}"，请检查配置（cards.csv / CARD_DEFS）`);
  }
  const base: Card = {
    id: uid('card'),
    defId: def.defId,
    name: def.name,
    rank: def.rank,
    school: def.school,
    rarity: def.rarity,
    cost: def.cost,
    desc: def.desc,
    effects: def.effects,
    upgraded: false,
    isImmortal: def.isImmortal,
    upgrade: def.upgrade,
    art: def.art,
    sfx: def.sfx,
    exhaust: def.exhaust,
    retain: def.retain,
    cardType: def.cardType,
    playCondition: def.playCondition,
    dudChance: def.dudChance,
    forbidDraw: def.forbidDraw,
    onKillGainMaxHp: def.onKillGainMaxHp,
  };
  if (upgraded && def.upgrade) {
    return applyUpgrade(base, def.upgrade);
  }
  return base;
}

export function applyUpgrade(card: Card, up: Partial<Card>): Card {
  return { ...card, ...up, upgraded: true };
}

// 流派专属至宝节奏减费：拥有 schoolEnergyDiscount 的至宝不再无条件永久减费，
// 而是改为「每打出 3 张本流派蛊虫后，下一张该流派真元消耗减 1」的节奏奖励。
// 减费次数以战斗内状态 schoolDiscountCharge[school] 累积，抽到对应流派蛊虫时兑现并消耗一次。
// 该函数用于抽牌/起手时：若某流派有待兑现的减费次数，则对该张卡减 1 真元并记录 baseCost 供 UI 划线。
export function applyDrawnDiscount(card: Card, state: CombatState): Card {
  const charge = state.schoolDiscountCharge[card.school] || 0;
  if (charge <= 0) return card;
  const original = card.baseCost ?? card.cost;
  const newCost = Math.max(0, original - 1);
  if (newCost === card.cost) return card;
  state.schoolDiscountCharge[card.school] = charge - 1;
  return { ...card, cost: newCost, baseCost: original };
}

// 打出一张本流派蛊虫后推进节奏计数：每累计打出 3 张，为该流派追加 1 次「下一张减费」charge。
// 返回是否新增了一次减费机会（用于日志）。
export function advanceSchoolDiscount(state: CombatState, card: Card): boolean {
  const relics = state.player.relics.filter((r) => r.school === card.school && r.schoolEnergyDiscount);
  if (relics.length === 0) return false;
  const countKey = `__schoolPlay_${card.school}`;
  const n = (state.playCount[countKey] || 0) + 1;
  state.playCount[countKey] = n;
  if (n % 3 === 0) {
    state.schoolDiscountCharge[card.school] = (state.schoolDiscountCharge[card.school] || 0) + 1;
    return true;
  }
  return false;
}

// 转数压制：主角转数每低于蛊虫转数 3 转，催动该蛊虫额外消耗 +1 真元。
// 例：主角0转催动3转蛊虫 +1、6转 +2、9转 +3；主角转数≥蛊虫转数则无附加费。
export function rankSurcharge(rank: number, level: number): number {
  const lv = level ?? 0;
  if (rank <= lv) return 0;
  return Math.floor((rank - lv) / 3);
}

// 对单张蛊虫叠加「转数压制」附加真元。与 applyCostDiscount 思路一致：进入战斗前将附加费并入 cost，
// 使 playCard / UI 无需额外处理。baseCost 仅在存在流派减费（已带 baseCost）时同步上抬，
// 让划线（原价）也含转数附加费，保持显示一致。
export function applyRankSurcharge(card: Card, level: number): Card {
  const surcharge = rankSurcharge(card.rank, level);
  if (surcharge <= 0) return card;
  const result: Card = { ...card, cost: card.cost + surcharge };
  if (card.baseCost != null) result.baseCost = card.baseCost + surcharge;
  return result;
}

// ===== 战斗状态 =====
export interface CombatState {
  player: Player;
  enemy: Enemy;
  drawPile: Card[];
  hand: Card[];
  discardPile: Card[];
  exhaustPile: Card[];      // 消耗堆：打出后移出本场，不再重新加入抽牌堆
  turn: number;
  comboSchool: string | null; // 本回合已打出的流派（杀招联动）
  playedThisTurn: Card[];       // 本回合已打出的蛊虫实例（用于「重演」仙蛊特效），endTurn 清零
  schoolDiscountCharge: Record<string, number>; // 流派节奏减费：各流派待兑现的「下一张减1真元」次数（由 schoolEnergyDiscount 至宝驱动）
  playCount: Record<string, number>; // 按 defId 累计已打出次数（用于递增值 increment 逐次递增，如天机蛊窥天机折寿）
  over: boolean;
  result: 'win' | 'lose' | null;
  log: string[];
  noDraw: boolean;        // 本回合是否已禁止抽卡（通玄蛊等发动后）
  lastDud: boolean;       // 上一张打出的牌是否空放（哑火）——供 UI 弹「催动失败」提示
  seed: number;            // 战斗种子（重开战斗复用）
  _rng?: () => number;    // 种子随机数生成器（内部使用，从头到尾同序列）
  kmCharges: Record<string, number>; // 已获仙道杀招的战斗内剩余充能
  skipEnemyNext?: boolean;          // 逆流河/星澜巨柱：跳过敌人下一次行动
  enemyIntentMult?: number;         // 见面曾相识：敌人下次行动伤害倍率（<1 削弱）
  pendingMaxHpGain: number;         // 本场战斗中因卡牌效果累计的最大生命增益（血颅蛊等）
}

// 从敌人定义创建敌人实例（chapter 用于难度缩放）
export function makeEnemy(defId: string, chapter = 1, rng?: () => number): Enemy {
  const def = ENEMY_DEFS[defId] as EnemyDef;
  const [lo, hi] = def.maxHp;

  // Boss 的数值（血量/意图）已在 enemies.ts 中按章节硬编码递增，
  // 不再叠加 chapterScale，避免双重放大；普通/精英则按章节缩放。
  if (def.isBoss) {
    const baseHp = lo + randInt(hi - lo + 1, rng);
    const bossHp = Math.round(baseHp * 0.95); // Boss 血量也下调 5%
    return {
      id: uid('enemy'),
      defId,
      name: def.name,
      maxHp: bossHp,
      hp: bossHp,
      block: 0,
      intents: def.intents.map((it) => ({ ...it })),
      intentIndex: 0,
      debuffs: {},
      isBoss: true,
      isElite: def.isElite,
    };
  }

  /*敌人血量*/
  const baseHp = lo + randInt(hi - lo + 1, rng);
  const maxHp = Math.round(baseHp * chapterHpScale(chapter) * 0.95); // 全局敌人血量增加下调 5%

  // 缩放意图数值（攻击/蓄力按伤害系数，防御适度，中毒层数不缩放）
  const scale = chapterScale(chapter);
  const intents = def.intents.map((it) => {
    if (it.type === 'attack' || it.type === 'charge') {
      const scaled = Math.round((it.value || 0) * scale);
      const desc = it.desc && it.value != null ? it.desc.replace(String(it.value), String(scaled)) : it.desc;
      return { ...it, value: scaled, desc };
    }
    if (it.type === 'defend') {
      const scaled = Math.round((it.value || 0) * (1 + (scale - 1) * 0.5));
      const desc = it.desc && it.value != null ? it.desc.replace(String(it.value), String(scaled)) : it.desc;
      return { ...it, value: scaled, desc };
    }
    return it;
  });

  return {
    id: uid('enemy'),
    defId,
    name: def.name,
    maxHp,
    hp: maxHp,
    block: 0,
    intents,
    intentIndex: 0,
    debuffs: {},
    isBoss: false,
    isElite: def.isElite,
  };
}

export function currentIntent(enemy: Enemy) {
  const raw = enemy.intents[enemy.intentIndex % enemy.intents.length];
  if (enemy.charged) {
    // 蓄力已充能，本回合立即释放（desc 用冒号分隔，与图标徽章分开，避免重复 💥）
    return { ...raw, type: 'charge' as const, value: enemy.charged.damage, desc: `释放蓄力：造成 ${enemy.charged.damage} 点伤` };
  }
  return raw;
}

// 获得真气（护盾）：本场护体（guard）联动，额外获得 guard 点真气
function gainBlock(state: CombatState, amount: number) {
  if (amount <= 0) { state.player.block += amount; return; }
  const extra = state.player.guard || 0;
  state.player.block += amount + extra;
  if (extra) state.log.push(`护体生效：额外真气 +${extra}`);
}

// 创建战斗（附带至宝效果）。seed 决定洗牌和敌人血量的随机结果
export function startCombat(player: Player, enemyDefId: string, chapter = 1, seed?: number): CombatState {
  const rng = seed != null ? createRng(seed) : undefined;
  const finalSeed = seed ?? (Date.now() + Math.floor(Math.random() * 100000));
  const enemy = makeEnemy(enemyDefId, chapter, rng);
  // 流派专属至宝「节奏减费」：不再进战斗时永久减费，改为运行时按打出节奏兑现（见 applyDrawnDiscount）。
  // 这里仅对每张卡叠加「转数压制」附加费；减费在抽牌/起手时动态应用。
  const drawPile = shuffle(
    player.deck.map((c) => applyRankSurcharge({ ...c }, player.level)),
    rng,
  );

  // 仙元（蛊仙级专属资源）：6 转前恒为 0；仅 6 转起跨战斗携带，并由 advanceAfterNode 每完成一个节点恢复 +1（不超过上限），与真元独立。
  const maxImmortalEssence = immortalEssenceCap(player.level) + (player.essenceCap || 0);
  // 仙道杀招每场剩余充能：基础充能 +（转数 ≥6 时的额外充能）
  const kmCharges: Record<string, number> = {};
  for (const id of player.killerMoves ?? []) {
    const km = KILLER_MOVE_DEFS[id];
    if (km) kmCharges[id] = km.charges + (player.level >= 6 && km.chg6 ? 1 : 0);
  }

  const state: CombatState = {
    player: { ...player, block: 0, attackBuff: 0, power: 0, guard: 0, relics: [...player.relics, ...perkRelics(player)], immortalEssence: player.level >= 6 ? Math.min(player.immortalEssence, maxImmortalEssence) : 0 },
    enemy,
    drawPile,
    hand: [],
    discardPile: [],
    exhaustPile: [],
    turn: 0,
    comboSchool: null,
    playedThisTurn: [],
    playCount: {},
    schoolDiscountCharge: {},
    over: false,
    result: null,
    log: [`遭遇 ${enemy.name}！`],
    noDraw: false,
    lastDud: false,
    seed: finalSeed,
    _rng: rng,
    kmCharges,
    skipEnemyNext: false,
    enemyIntentMult: 1,
    pendingMaxHpGain: 0,
  };

  // 战斗开始：记录第 1 回合开始
  state.log.push(`第${state.turn + 1}回合开始`);

  // 至宝：战斗开始各类加成
  const combatStartRelics = state.player.relics.filter((r) => r.trigger === 'combatStart');
  const turnStartRelics = state.player.relics.filter((r) => r.trigger === 'turnStart');
  const passiveRelics = state.player.relics.filter((r) => r.trigger === 'passive');

  // 真元：首回合 = 基础 + 战斗开始(仅首回合) + 回合开始(常驻) + 常驻
  const combatStartEnergy = combatStartRelics.reduce((s, r) => s + (r.energyBonus || 0), 0);
  const perTurnEnergy = turnStartRelics.reduce((s, r) => s + (r.energyBonus || 0), 0)
    + passiveRelics.reduce((s, r) => s + (r.energyBonus || 0), 0);
  // 抽牌：战斗开始(仅首回合) + 回合开始(常驻)
  const combatStartDraw = combatStartRelics.reduce((s, r) => s + (r.drawBonus || 0), 0);
  const turnStartDraw = turnStartRelics.reduce((s, r) => s + (r.drawBonus || 0), 0);
  // 护盾：回合开始(常驻)
  const turnStartBlock = turnStartRelics.reduce((s, r) => s + (r.blockOnTurn || 0), 0);

  state.player.energy = state.player.baseEnergy + combatStartEnergy + perTurnEnergy;
  gainBlock(state, turnStartBlock);
  drawCards(state, SETTINGS.drawPerTurn + combatStartDraw + turnStartDraw);

  // 敌人首意图
  return state;
}

const MAX_HAND = 10;

export function drawCards(state: CombatState, n: number): void {
  if (state.noDraw) return; // 本回合已被禁止抽卡（通玄蛊等）
  for (let i = 0; i < n; i++) {
    if (state.drawPile.length === 0) {
      if (state.discardPile.length === 0) break;
      state.drawPile = shuffle(state.discardPile, state._rng);
      state.discardPile = [];
    }
    const card = state.drawPile.pop();
    if (!card) continue;
    const discounted = applyDrawnDiscount(card, state);
    if (discounted !== card && discounted.baseCost != null) {
      state.log.push(`${discounted.name} 触发流派减费：真元 -1（${discounted.baseCost} → ${discounted.cost}）`);
    }
    if (state.hand.length >= MAX_HAND) {
      // 手牌已满，超出部分直接弃掉
      state.discardPile.push(discounted);
      state.log.push(`手牌已满，${discounted.name} 弃入弃牌堆`);
    } else {
      state.hand.push(discounted);
    }
  }
}

// 出牌
export function playCard(state: CombatState, handIndex: number): boolean {
  if (state.over) return false;
  const card = state.hand[handIndex];
  if (!card) return false;

  // 真元消耗：card.cost 已在进战斗时计入流派专属至宝减费，此处直接结算
  if (card.cost > state.player.energy) return false;
  // 打出门槛：生命百分比低于阈值才可打出（绝境逆转类仙蛊）
  if (card.playCondition && state.player.hp > state.player.maxHp * card.playCondition.hpPercentBelow) {
    const hpLimit = Math.floor(state.player.maxHp * card.playCondition.hpPercentBelow);
    state.log.push(`${card.name} 需绝境（生命 < ${hpLimit}）方可催动`);
    return false;
  }

  state.player.energy -= card.cost;
  const penalty = rankSurcharge(card.rank, state.player.level);
  if (penalty > 0) {
    state.log.push(`催动 ${card.name}：受转数压制（主角 ${state.player.level} 转 < 蛊虫 ${card.rank} 转），额外消耗 ${penalty} 真元（共 ${card.cost}）`);
  } else {
    state.log.push(`催动 ${card.name}`);
  }

  // 哑火：按概率空放——效果不生效，但仍被消耗（如春秋蝉逆转时光有概率失败）
  // 用独立随机源 Math.random()，保证每次催动都是真实独立的「概率」，
  // 不受战斗种子序列影响；否则同一场战斗里哑火结果恒定，玩家感知不到配置的概率在生效。
  const dud = card.dudChance != null && Math.random() < card.dudChance;
  state.lastDud = dud;
  if (dud) {
    state.log.push(`${card.name} 逆转时光失败，空放！（效果未生效，仍被消耗）`);
  } else {
    // 杀招联动：本回合已用同流派蛊虫
    const combo = state.comboSchool === card.school;
    // 递增值：本次打出使用的递增计数 n = 该蛊虫本场已打出次数（0-based，首次为 0）
    const n = state.playCount[card.defId] || 0;

    for (const e of card.effects) {
      applyEffect(state, e, combo, card, n);
    }
    // 本次打出结束后再推进计数，确保同一张蛊虫本次所有效果共用同一 n，下一次打出才 +1
    state.playCount[card.defId] = n + 1;

    // 惩罚型蛊虫：发动后本回合禁止再抽卡（自身的抽牌已在本循环内完成）
    if (card.forbidDraw) {
      state.noDraw = true;
      state.log.push(`${card.name} 发动，本回合无法再抽卡`);
    }

    // 记录流派用于后续联动：始终以「上一张打出的牌」的流派为准，
    // 这样相邻同流派蛊虫连续打出才会触发杀招联动（而非锁定本回合首张流派）
    state.comboSchool = card.school;

    // 流派专属至宝「节奏减费」：每累计打出 3 张本流派蛊虫，为该流派追加 1 次「下一张减费」机会
    if (advanceSchoolDiscount(state, card)) {
      state.log.push(`${card.school} 节奏减费蓄满：下一张${card.school}蛊虫真元 -1`);
    }

    // 流派专属至宝：打出该流派蛊虫时的额外效果
    // firstTurnOnly 的流派突破至宝仅在每场战斗首回合（turn===0）生效，超出首回合则失效
    for (const r of state.player.relics.filter((rr) => rr.school === card.school)) {
      if (r.firstTurnOnly && state.turn !== 0) continue;
      if (r.schoolDamageOnPlay) {
        const hit = dealToEnemy(state, rollDamage(r.schoolDamageOnPlay));
        state.log.push(`${r.name} 额外造成 ${hit.dealt} 点伤${hit.absorbed > 0 ? `（真气抵消 ${hit.absorbed}）` : ''}`);
      }
      if (r.schoolHealOnPlay) state.player.hp = Math.min(state.player.maxHp, state.player.hp + r.schoolHealOnPlay);
      if (r.schoolDrawBonus) drawCards(state, r.schoolDrawBonus);
      if (r.schoolBlockOnCombo && combo) {
        gainBlock(state, r.schoolBlockOnCombo);
        state.log.push(`${r.name} 杀招联动：真气 +${r.schoolBlockOnCombo}`);
      }
    }
  }

  // 离手：打出即用掉。消耗牌（含哑火）进消耗堆（本场不再用）；其余进弃牌堆。
  // 注：retain 仅影响"回合结束弃手牌"时是否留手，不改变"打出后"的去向。
  state.hand.splice(handIndex, 1);
  if (card.exhaust || dud) {
    state.exhaustPile.push(card);
    state.log.push(`${card.name} 消耗`);
    } else {
      state.discardPile.push(card);
    }

    // 记录本回合打出的蛊虫，供「重演」类仙蛊特效（如大力真武蛊）再现
    state.playedThisTurn.push(card);

    checkDeath(state);
    return true;
}

/** 引爆流血：立即结算等于当前流血层数的伤害（无视真气）并减半层数 */
function resolveBleedDetonate(state: CombatState, target: Enemy, log: boolean, bonusDamage = 0, healOnDetonate = 0): void {
  const bleed = target.debuffs?.bleed;
  if (!bleed || bleed <= 0) {
    if (log) state.log.push('引爆失败：目标未流血');
    return;
  }
  target.hp -= bleed;
  if (log) state.log.push(`引爆流血：${target.name} 掉血 ${bleed}（无视真气）`);
  // 流血伤害转化为玩家生命恢复
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + bleed);
  if (log) state.log.push(`你吸食鲜血恢复 ${bleed} 生命`);
  if (bonusDamage) {
    target.hp -= bonusDamage;
    if (log) state.log.push(`撕扯伤口额外 +${bonusDamage} 伤`);
  }
  target.debuffs!.bleed = bleed <= 1 ? 0 : Math.floor(bleed / 2);
  if (healOnDetonate) {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + healOnDetonate);
    if (log) state.log.push(`吸食鲜血额外回复 ${healOnDetonate}`);
  }
  if (target.hp < 0) target.hp = 0;
}

function applyComboBonus(state: CombatState, type: string, value: number, card: Card): void {
  // 杀招联动附加奖励：除攻击类（comboType==='attack'，已在 attack 分支内联处理）外，
  // defend / guard / draw 等都会以外挂 comboType 形式挂在非攻击效果上
  // （如硬气蛊/铜皮蛊/战意蛊的「联动额外真气」、金罡蛊的「联动护体」、惯力蛊的「联动抽牌」）。
  if (type === 'defend') {
    gainBlock(state, value);
    state.log.push(`杀招联动：真气 +${value}`);
  } else if (type === 'guard') {
    state.player.guard = (state.player.guard || 0) + value;
    state.log.push(`杀招联动：护体 +${value}`);
  } else if (type === 'draw') {
    drawCards(state, value);
    state.log.push(`杀招联动：抽 ${value} 张牌`);
  } else if (type === 'bleed') {
    // 血道联动挂流血层数（血战蛊/血手印蛊 combo）
    state.enemy.debuffs = state.enemy.debuffs || {};
    state.enemy.debuffs.bleed = (state.enemy.debuffs.bleed || 0) + value;
    state.log.push(`杀招联动：施加流血 ${value} 层`);
  } else if (type === 'detonate') {
    // 血道联动引爆流血（噬血蛊 combo）
    resolveBleedDetonate(state, state.enemy, false, 0, 0);
  } else if (type === 'buff') {
    // 血道联动额外 buff（血沸蛊 combo）
    state.player.attackBuff += value;
    state.log.push(`杀招联动：本回合伤害 +${value}`);
  } else if (type === 'heal') {
    // 血道联动回血（浴血蛊 combo）
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + value);
    state.log.push(`杀招联动：恢复 ${value} 生命`);
  }
}

function applyEffect(state: CombatState, e: Card['effects'][number], combo: boolean, card: Card, rampN = 0): void {
  const p = state.player;
  const en = state.enemy;
  switch (e.type) {
    case 'attack': {
      // 递增值：效果实际数值 = 基础值(value) + 递增值(increment) × 已打出次数
      const effVal = (e.value || 0) + (e.increment || 0) * rampN;
      if (e.target === 'self') {
        // 自伤（如天机蛊窥天机折寿）：随逐次打出递增扣血
        p.hp = Math.max(0, p.hp - effVal);
        state.log.push(`${card.name} 自伤 ${effVal} 点`);
      } else {
        let dmg = rollDamage(effVal + p.attackBuff + (p.power || 0));
        if (combo && e.comboType === 'attack') dmg += e.comboValue || 0;
        // 流派专属至宝：该流派攻击伤害加成（百分比）
        const atkRelics = state.player.relics.filter((r) => r.school === card.school && r.schoolAttackBonus);
        const atkBonus = atkRelics.reduce((s, r) => s + (r.schoolAttackBonus || 0), 0);
        if (atkBonus) {
          const before = dmg;
          dmg = Math.round(dmg * (1 + atkBonus / 100));
          state.log.push(`${atkRelics.map((r) => r.name).join('、')} 攻击 +${atkBonus}%：${before} → ${dmg}`);
        }
        const hit = dealToEnemy(state, dmg);
        state.log.push(`你 造成 ${hit.dealt} 点伤${hit.absorbed > 0 ? `（真气抵消 ${hit.absorbed}）` : ''}`);
        // 吸血护盾：伤害转化为真气（血幕天华蛊等）
        if (e.blockOnDamageRatio) {
          const shield = Math.round(hit.dealt * e.blockOnDamageRatio);
          gainBlock(state, shield);
          state.log.push(`吸血护盾：真气 +${shield}`);
        }
      }
      break;
    }
    case 'defend': {
      // 流派专属至宝：该流派真气护盾加成（百分比）
      const defRelics = state.player.relics.filter((r) => r.school === card.school && r.schoolDefendBonus);
      const defBonus = defRelics.reduce((s, r) => s + (r.schoolDefendBonus || 0), 0);
      const base = (e.value || 0) + (e.increment || 0) * rampN;
      const val = Math.round(base * (1 + defBonus / 100));
      gainBlock(state, val);
      state.log.push(`获得 ${val} 真气`);
      if (defBonus) state.log.push(`${defRelics.map((r) => r.name).join('、')} 真气 +${defBonus}%：${base} → ${val}`);
      break;
    }
    case 'draw':
      drawCards(state, e.amount || 1);
      state.log.push(`抽 ${e.amount || 1} 张牌`);
      break;
    case 'gainEnergy': {
      // 直接获得真元，不增加攻击（天机蛊/化劫蛊/通玄蛊/春秋蝉等「真元+X」用）
      const v = e.value || 0;
      p.energy += v;
      state.log.push(`真元 +${v}`);
      break;
    }
    case 'buff':
      // 自身增益：本回合伤害 +N（回合清零）
      p.attackBuff += e.value || 0;
      state.log.push(`本回合伤害 +${e.value || 0}`);
      break;
    case 'power':
      // 力量：本场常驻攻击增益（不随回合清零）
      p.power = (p.power || 0) + (e.value || 0);
      state.log.push(`力量 +${e.value || 0}`);
      break;
    case 'guard':
      // 护体：本场常驻，每次获得真气（护盾）时额外获得 guard 点真气（护盾）
      p.guard = (p.guard || 0) + (e.value || 0);
      state.log.push(`护体 +${e.value || 0}`);
      break;
    case 'poison':
      en.debuffs = en.debuffs || {};
      en.debuffs.poison = (en.debuffs.poison || 0) + (e.value || 0);
      break;
    case 'bleed':
      en.debuffs = en.debuffs || {};
      en.debuffs.bleed = (en.debuffs.bleed || 0) + (e.value || 0);
      break;
    case 'weaken': {
      en.debuffs = en.debuffs || {};
      en.debuffs.weak = (en.debuffs.weak || 0) + (e.value || 0);
      state.log.push(`${en.name} 陷入虚弱 ${e.value}`);
      break;
    }
    case 'vulnerable': {
      en.debuffs = en.debuffs || {};
      en.debuffs.vulnerable = (en.debuffs.vulnerable || 0) + (e.value || 0);
      state.log.push(`${en.name} 陷入易伤 ${e.value}`);
      break;
    }
    case 'heal':
      p.hp = Math.min(p.maxHp, p.hp + (e.value || 0));
      break;
    case 'selfDamage': {
      // 递增值：自伤量 = 基础值(value) + 递增值(increment) × 已打出次数
      let dmg = (e.value || 0) + (e.increment || 0) * rampN;
      // 比例自伤（血河蛊：半血自伤）
      if (e.selfDamageRatio) {
        dmg += Math.floor(p.hp * e.selfDamageRatio);
      }
      p.hp = Math.max(0, p.hp - dmg);
      state.log.push(`${card.name} 反噬，自伤 ${dmg}`);
      break;
    }
    case 'replayPlayed': {
      const filterSchool = e.school;
      const times = Math.max(1, e.times || 1);
      const played = state.playedThisTurn.filter(
        (c) =>
          c.defId !== card.defId &&                                   // 不重演自身
          !c.effects.some((ef) => ef.type === 'replayPlayed') &&     // 避免重演类蛊虫递归
          (!filterSchool || c.school === filterSchool),
      );
      if (played.length === 0) {
        state.log.push(
          `${card.name} 重演：本回合${filterSchool ? `未打出${filterSchool}蛊` : '无可用蛊虫'}。`,
        );
        break;
      }
      for (let t = 0; t < times; t++) {
        for (const pc of played) {
          const combo = state.comboSchool === pc.school; // 重演时沿用本回合杀招联动状态
          state.log.push(`【重演】${card.name} 再现 ${pc.name}！`);
          for (const ef of pc.effects) applyEffect(state, ef, combo, pc, state.playCount[pc.defId] || 0);
        }
      }
      break;
    }
    case 'detonate': {
      // 引爆流血：立即结算流血伤害并减半，可选附加伤害/回血（噬血蛊/血怒蛊）
      resolveBleedDetonate(state, state.enemy, true, e.bonusDamage, e.healOnDetonate);
      break;
    }
    case 'bloodScaling': {
      // 已损生命增益（血影蛊/血汗蛊/血神子）
      const missing = state.player.maxHp - state.player.hp;
      const steps = Math.floor(missing / (e.perMissingHp || 1));
      const bonus = steps * (e.bonusValue || 0);
      const total = (e.value || 0) + bonus;
      if (e.bonusType === 'attack') {
        const dmg = rollDamage(total + p.attackBuff + (p.power || 0));
        const atkRelics = state.player.relics.filter((r) => r.school === card.school && r.schoolAttackBonus);
        const atkBonus = atkRelics.reduce((s, r) => s + (r.schoolAttackBonus || 0), 0);
        let finalDmg = dmg;
        if (atkBonus) {
          const before = finalDmg;
          finalDmg = Math.round(finalDmg * (1 + atkBonus / 100));
          state.log.push(`${atkRelics.map((r) => r.name).join('、')} 攻击 +${atkBonus}%：${before} → ${finalDmg}`);
        }
        const hit = dealToEnemy(state, finalDmg);
        state.log.push(`血影噬敌造成 ${hit.dealt} 点伤（已损生命 ${missing}，额外+${bonus}）`);
      } else if (e.bonusType === 'defend') {
        gainBlock(state, total);
        state.log.push(`血汗成痂获得 ${total} 真气（已损生命 ${missing}，额外+${bonus}）`);
      } else if (e.bonusType === 'heal') {
        p.hp = Math.min(p.maxHp, p.hp + total);
        state.log.push(`回血 ${total}（已损生命 ${missing}，额外+${bonus}）`);
      }
      break;
    }
    case 'gainMaxHp': {
      // 永久生命上限 +value（血河蛊）
      state.player.maxHp += e.value || 0;
      if (e.alsoHeal) {
        state.player.hp = Math.min(state.player.maxHp, state.player.hp + (e.value || 0));
      }
      state.log.push(`血海扩张：永久生命上限 +${e.value || 0}`);
      break;
    }
    case 'loseMaxHp': {
      // 永久生命上限 -value（血誓蛊）
      const loss = e.value || 0;
      state.player.maxHp = Math.max(1, state.player.maxHp - loss);
      if (e.clampCurrent && state.player.hp > state.player.maxHp) {
        state.player.hp = state.player.maxHp;
      }
      state.log.push(`血誓削减：永久生命上限 -${loss}（当前上限 ${state.player.maxHp}）`);
      break;
    }
  }

  // 杀招联动额外效果：comboType/comboValue 在联动时附加对应类型奖励。
  // 攻击类（comboType==='attack'）已在上方 attack 分支内联处理；
  // 此处统一处理防御类（comboType==='defend'，如硬气蛊/铜皮蛊/战意蛊的「额外真气」）。
  if (combo && e.comboType && e.comboType !== 'attack') {
    applyComboBonus(state, e.comboType, e.comboValue || 0, card);
  }
}

function dealToEnemy(state: CombatState, dmg: number): { dealt: number; absorbed: number } {
  const en = state.enemy;
  let final = dmg;
  // 易伤：受到的伤害提高 50%
  if (en.debuffs?.vulnerable) final = Math.round(final * 1.5);
  let remain = final;
  let absorbed = 0;
  if (en.block > 0) {
    absorbed = Math.min(en.block, remain);
    en.block -= absorbed;
    remain -= absorbed;
  }
  en.hp -= remain;
  if (en.hp < 0) en.hp = 0;
  return { dealt: final, absorbed };
}

// 无视真气、必中地造成固定伤害（仙道杀招·反噬/灾劫/穿透用）
function dealTrue(state: CombatState, dmg: number): void {
  if (dmg <= 0) return;
  const en = state.enemy;
  let final = dmg;
  if (en.debuffs?.vulnerable) final = Math.round(final * 1.5);
  en.hp -= final;
  if (en.hp < 0) en.hp = 0;
  state.log.push(`无视真气造成 ${final} 点伤`);
}

// 按转数缩放仙道杀招主数值：base + upgrade * (转数-1)。level ≤1（0转/1转）时不缩放
function scaleEffect(base: KillerEffect, up: KillerUpgrade | undefined, level: number): KillerEffect {
  if (!up || level <= 1) return base;
  const f = level - 1;
  const merged: Record<string, unknown> = { ...(base as unknown as Record<string, unknown>) };
  for (const k of Object.keys(up)) {
    const bv = (base as unknown as Record<string, unknown>)[k];
    const uv = (up as unknown as Record<string, unknown>)[k];
    if (typeof bv === 'number' && typeof uv === 'number') merged[k] = bv + uv * f;
  }
  return merged as unknown as KillerEffect;
}

/**
 * 生成杀招的「真实描述」：按当前转数(level)把升级增量套用到效果数值后，
 * 重写描述文本中的数字，使界面展示与 resolveKillerMove 实际结算一致。
 */
export function describeKillerMove(move: KillerMove, level: number): string {
  const e = scaleEffect(move.effect, move.upgrade ?? {}, level);
  let text = '';
  switch (e.kind) {
    case 'replaySchool':
      text = `奴力合流：重演本回合打出的全部【力道】蛊虫效果一次；额外造成 重演次数×${e.bonusPerReplay} 点伤害并获等量护盾。若本回合未出力道蛊，则力道虚影冲锋（伤害 ${e.fallbackDamage} + 力量×2，获等量护盾）。`;
      break;
    case 'reflectIntent':
      if (move.id === 'zhao_zai') {
        text = `运道绝技：将敌人攻势逆反为灾劫（无视真气）。若其意图为攻击，造成 ${e.mult}× 意图伤害；否则造成 ${e.fixedIfNonAttack} 点固定灾劫。自身获得 ${e.selfBlock ?? 0} 点真气。`;
      } else {
        text = `封印敌人下一次行动，并将其攻势逆反为伤害（无视真气），造成 ${e.mult}× 当前意图伤害并令其易伤 ${e.vuln ?? 0}。`;
      }
      break;
    case 'multiAttack':
      text = `木道绝技：${Math.min(5, e.hits)} 段落英攻击，每段 ${e.value} 点伤害；削去敌人 ${e.powerDrain ?? 0} 点攻击增益并施加流血 ${e.bleed ?? 0}。`;
      break;
    case 'bigStrike':
      if (move.id === 'wu_shuang') {
        text = `星道绝技：青月斩造成 ${e.value} 点伤害，其中 ${Math.round(Math.min(1, e.pierceShield ?? 0) * 100)}% 穿透真气；破甲（清空敌人真气）并令其易伤 ${e.vuln ?? 0}。`;
      } else {
        text = `星道绝技：直线星光巨柱，对敌人造成 ${e.value} 点伤害，并使其眩晕（跳过下一次行动）。`;
      }
      break;
    case 'summon':
      text = `凶雷分身：召雷造成 ${e.value} 点伤害，随后自爆追加 ${e.bonus} 点伤害；立即获得 ${e.block} 点真气护盾。`;
      break;
    case 'amnesia':
      text = `态度·智道：令敌人「忘记」——削减其 ${e.shieldDrain ?? 0} 点真气，并使其下一次行动伤害 -${Math.round((1 - (e.nextIntentMult ?? 1)) * 100)}%。`;
      break;
  }
  return `${text}（仙元 ${move.cost}）`;
}

function resolveKillerMove(state: CombatState, move: KillerMove): void {
  const p = state.player;
  const en = state.enemy;
  const eff = scaleEffect(move.effect, move.upgrade, p.level);
  switch (eff.kind) {
    case 'replaySchool': {
      const played = state.playedThisTurn.filter((c) => c.school === eff.school);
      if (played.length === 0) {
        const dmg = rollDamage(eff.fallbackDamage + (p.power || 0) * 2);
        const hit = dealToEnemy(state, dmg);
        gainBlock(state, hit.dealt);
        state.log.push(`力道虚影冲锋造成 ${hit.dealt} 点伤，获等量真气`);
      } else {
        for (const pc of played) {
          state.log.push(`【重演】万我 再现 ${pc.name}！`);
          for (const e of pc.effects) {
            applyEffect(state, e, state.comboSchool === pc.school, pc, state.playCount[pc.defId] || 0);
          }
        }
        const bonus = eff.bonusPerReplay * played.length;
        if (bonus > 0) {
          const hit = dealToEnemy(state, rollDamage(bonus + (p.power || 0)));
          gainBlock(state, hit.dealt);
          state.log.push(`奴力合流额外造成 ${hit.dealt} 点伤，获等量真气`);
        }
      }
      break;
    }
    case 'reflectIntent': {
      const intent = currentIntent(en);
      const atkDmg = (intent.type === 'attack' || intent.type === 'charge') ? (intent.value || 0) : 0;
      const dmg = atkDmg > 0 ? Math.round(atkDmg * eff.mult) : (eff.fixedIfNonAttack || 0);
      if (dmg > 0) {
        dealTrue(state, dmg);
        state.log.push(`逆反/灾劫造成 ${dmg} 点伤（无视真气）`);
      }
      if (eff.vuln) { en.debuffs = en.debuffs || {}; en.debuffs.vulnerable = (en.debuffs.vulnerable || 0) + eff.vuln; }
      if (eff.selfBlock) gainBlock(state, eff.selfBlock);
      // 封印不受伤害是否为 0 影响：敌人意图为下毒/防御等非攻击行动时，杀招仍能封印其下次行动
      if (eff.seal) state.skipEnemyNext = true;
      break;
    }
    case 'multiAttack': {
      const hits = Math.min(5, eff.hits); // 段数上限 5（见 killerMoves 落英注释）
      for (let i = 0; i < hits; i++) {
        const dmg = rollDamage(eff.value + (p.power || 0) + p.attackBuff);
        const hit = dealToEnemy(state, dmg);
        state.log.push(`落英缤纷 第${i + 1}击造成 ${hit.dealt} 点伤`);
      }
      if (eff.powerDrain) en.atkDown = (en.atkDown || 0) + eff.powerDrain;
      if (eff.bleed) { en.debuffs = en.debuffs || {}; en.debuffs.bleed = (en.debuffs.bleed || 0) + eff.bleed; }
      break;
    }
    case 'bigStrike': {
      let dmg = rollDamage(eff.value + (p.power || 0) + p.attackBuff);
      if (en.debuffs?.vulnerable) dmg = Math.round(dmg * 1.5);
      const pierce = Math.min(1, eff.pierceShield || 0); // 穿透率上限 100%
      const pierceAmt = Math.round(dmg * pierce);
      const normalAmt = dmg - pierceAmt;
      if (pierceAmt > 0) dealTrue(state, pierceAmt);
      if (normalAmt > 0) dealToEnemy(state, normalAmt);
      state.log.push(`青月斩造成 ${dmg} 点伤（穿透 ${pierceAmt}）`);
      if (eff.clearShield) { en.block = 0; state.log.push('破甲：敌人真气清零'); }
      if (eff.vuln) { en.debuffs = en.debuffs || {}; en.debuffs.vulnerable = (en.debuffs.vulnerable || 0) + eff.vuln; }
      if (eff.stun) state.skipEnemyNext = true;
      break;
    }
    case 'summon': {
      const dmg1 = rollDamage(eff.value + (p.power || 0) + p.attackBuff);
      const hit1 = dealToEnemy(state, dmg1);
      state.log.push(`雷神子召雷造成 ${hit1.dealt} 点伤`);
      if (eff.bonus) {
        const dmg2 = rollDamage(eff.bonus + (p.power || 0));
        const hit2 = dealToEnemy(state, dmg2);
        state.log.push(`雷神子自爆追加 ${hit2.dealt} 点伤`);
      }
      if (eff.block) gainBlock(state, eff.block);
      break;
    }
    case 'amnesia': {
      if (eff.shieldDrain) en.block = Math.max(0, en.block - eff.shieldDrain);
      if (eff.nextIntentMult) state.enemyIntentMult = (state.enemyIntentMult || 1) * eff.nextIntentMult;
      state.log.push('见面曾相识：敌人忘却意图，下次行动伤害削弱');
      break;
    }
  }
}

// 施展仙道杀招：校验仙元/充能 → 扣减 → 结算（不消耗真元）
export function useKillerMove(state: CombatState, kmId: string): boolean {
  if (state.over) return false;
  if (!(state.player.killerMoves ?? []).includes(kmId)) return false;
  const charges = state.kmCharges[kmId] ?? 0;
  if (charges <= 0) return false;
  const move = KILLER_MOVE_DEFS[kmId];
  if (!move) return false;
  if (state.player.immortalEssence < move.cost) return false;
  state.player.immortalEssence -= move.cost;
  state.kmCharges[kmId] = charges - 1;
  state.log.push(`施展仙道杀招 · ${move.name}！`);
  resolveKillerMove(state, move);
  checkDeath(state);
  return true;
}

// 结束回合：敌人行动 + 新的玩家回合
export function endTurn(state: CombatState): void {
  if (state.over) return;

  // 记录当前玩家回合结束（敌人行动前）
  state.log.push(`第${state.turn + 1}回合结束`);

  // 敌人中毒结算（每层每回合 -1，避免无限叠加；真气可抵消）
  if (state.enemy.debuffs?.poison) {
    const p = state.enemy.debuffs.poison;
    let remain = p;
    let absorbed = 0;
    if (state.enemy.block > 0) {
      absorbed = Math.min(state.enemy.block, remain);
      state.enemy.block -= absorbed;
      remain -= absorbed;
    }
    state.enemy.hp -= remain;
    state.log.push(`${state.enemy.name} 中毒掉血 ${remain}${absorbed > 0 ? `（真气抵消 ${absorbed}）` : ''}`);
    state.enemy.debuffs.poison = Math.max(0, p - 1);
    if (state.enemy.hp <= 0) { checkDeath(state); return; }
  }

  // 清除敌人上回合的真气：保留到玩家下回合攻击时抵挡，于下次敌人行动前清零
  state.enemy.block = 0;

  // 敌人流血结算（无法被真气抵挡，直接掉血；层数减半，贴合血道速成爆发；流逝的生命力被玩家吸收）
  if (state.enemy.debuffs?.bleed) {
    const p = state.enemy.debuffs.bleed;
    state.enemy.hp -= p;
    state.log.push(`${state.enemy.name} 流血掉血 ${p}（无视真气），你吸收生命力恢复 ${p}`);
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + p);
    state.enemy.debuffs.bleed = p <= 1 ? 0 : Math.floor(p / 2);
    if (state.enemy.hp <= 0) { checkDeath(state); return; }
  }

  // 玩家中毒结算（与敌人对称，真气可抵消）
  if (state.player.debuffs?.poison) {
    const p = state.player.debuffs.poison;
    let remain = p;
    let absorbed = 0;
    if (state.player.block > 0) {
      absorbed = Math.min(state.player.block, remain);
      state.player.block -= absorbed;
      remain -= absorbed;
    }
    state.player.hp -= remain;
    state.log.push(`你中毒掉血 ${remain}${absorbed > 0 ? `（真气抵消 ${absorbed}）` : ''}`);
    state.player.debuffs.poison = Math.max(0, p - 1);
    if (state.player.hp <= 0) { checkDeath(state); return; }
  }

  // 玩家流血结算（对称，无视真气直接掉血；层数减半；流逝的生命力被敌人吸收）
  if (state.player.debuffs?.bleed) {
    const p = state.player.debuffs.bleed;
    state.player.hp -= p;
    state.log.push(`你流血掉血 ${p}（无视真气），${state.enemy.name} 吸收生命力恢复 ${p}`);
    state.enemy.hp = Math.min(state.enemy.maxHp, state.enemy.hp + p);
    state.player.debuffs.bleed = p <= 1 ? 0 : Math.floor(p / 2);
    if (state.player.hp <= 0) { checkDeath(state); return; }
  }

  // 虚弱/易伤随回合递减（与中毒一致）
  if (state.enemy.debuffs?.weak) state.enemy.debuffs.weak = Math.max(0, state.enemy.debuffs.weak - 1);
  if (state.enemy.debuffs?.vulnerable) state.enemy.debuffs.vulnerable = Math.max(0, state.enemy.debuffs.vulnerable - 1);

  // 敌人行动
  enemyAct(state);

  if (state.over) return;
  checkDeath(state); // 敌人攻击可能导致玩家死亡
  if (state.over) return;

  // 新回合
  state.turn += 1;
  state.log.push(`第${state.turn + 1}回合开始`);
  state.player.block = 0; // 真气回合结束清除（用于抵挡本回合敌人攻击）
  state.player.attackBuff = 0;
  // 力量为整场常驻，不随回合清零（可为负，代表被诅咒减攻）
    state.comboSchool = null;
    state.playedThisTurn = []; // 新回合清空本回合出牌记录
    state.noDraw = false; // 新回合解除禁抽限制

  // 至宝：回合开始（回合开始 + 常驻 的真元加成）
  const turnEnergy = state.player.relics
    .filter((r) => r.trigger === 'turnStart' || r.trigger === 'passive')
    .reduce((s, r) => s + (r.energyBonus || 0), 0);
  const turnBlock = state.player.relics
    .filter((r) => r.trigger === 'turnStart')
    .reduce((s, r) => s + (r.blockOnTurn || 0), 0);
  const turnDraw = state.player.relics
    .filter((r) => r.trigger === 'turnStart')
    .reduce((s, r) => s + (r.drawBonus || 0), 0);

  state.player.energy = state.player.baseEnergy + turnEnergy;
  gainBlock(state, turnBlock);

  // 弃掉手牌：保留牌（retain）留在本回合手中，其余进弃牌堆
  const retained: Card[] = [];
  for (const c of state.hand) {
    if (c.retain) retained.push(c);
    else state.discardPile.push(c);
  }
  state.hand = retained;
  drawCards(state, SETTINGS.drawPerTurn + turnDraw);

  // 至宝：手牌数为 0 时触发 (handEmpty 至宝给予救急资源)
  if (state.hand.length === 0) {
    const handEmptyRelics = state.player.relics.filter((r) => r.trigger === 'handEmpty');
    const heEnergy = handEmptyRelics.reduce((s, r) => s + (r.energyBonus || 0), 0);
    const heDraw = handEmptyRelics.reduce((s, r) => s + (r.drawBonus || 0), 0);
    const heBlock = handEmptyRelics.reduce((s, r) => s + (r.blockOnTurn || 0), 0);
    if (heEnergy > 0) state.player.energy += heEnergy;
    if (heDraw > 0) drawCards(state, heDraw);
    if (heBlock > 0) gainBlock(state, heBlock);
    if (heEnergy > 0 || heDraw > 0 || heBlock > 0) {
      state.log.push(`手牌为空，至宝触发救急效果`);
    }
  }
}

/**
 * 敌人实际伤害（含虚弱 -25% / 减攻 atkDown / 削弱意图 ×mult）。
 * 减伤统一用 Math.floor，保证“至少减宣称比例”——避免奇数基数下 Math.round 四舍五入少减
 * （如 9 点伤 -50% 应为 4 而非 5）。UI 与引擎共用，确保意图显示值 == 结算值。
 */
export function previewEnemyDamage(enemy: Enemy, raw: number, intentMult = 1): number {
  let dmg = raw;
  if (enemy.debuffs?.weak) dmg = Math.floor(dmg * 0.75);
  if (enemy.atkDown) dmg = Math.max(0, dmg - enemy.atkDown);
  if (intentMult && intentMult !== 1) dmg = Math.floor(dmg * intentMult);
  return Math.max(1, dmg);
}

function enemyAct(state: CombatState): void {
  const en = state.enemy;

  // 逆流河/星澜巨柱：封印或眩晕——跳过本次行动（含蓄力释放）
  if (state.skipEnemyNext) {
    state.skipEnemyNext = false;
    en.intentIndex += 1;
    state.log.push(`${en.name} 行动被封印/眩晕，无法行动！`);
    checkDeath(state);
    return;
  }

  // 如果上回合蓄力已充能，本回合优先释放蓄力攻击
  if (en.charged) {
    const mult = state.enemyIntentMult && state.enemyIntentMult !== 1 ? state.enemyIntentMult : 1;
    let dmg = previewEnemyDamage(en, rollDamage(en.charged.damage), mult);
    if (mult !== 1) state.enemyIntentMult = 1;
    const chargeHit = dealToPlayer(state, dmg);
    state.log.push(`${en.name} 释放蓄力，造成 ${chargeHit.dealt} 点伤${chargeHit.absorbed > 0 ? `（真气抵消 ${chargeHit.absorbed}）` : ''}！`);
    en.charged = undefined;
    en.intentIndex += 1; // 蓄力释放完成，推进意图指针
    checkDeath(state);
    return;
  }

  const intent = currentIntent(en);
  state.log.push(`${en.name}：${intent.desc}`);
  switch (intent.type) {
    case 'attack': {
      const mult = state.enemyIntentMult && state.enemyIntentMult !== 1 ? state.enemyIntentMult : 1;
      let dmg = previewEnemyDamage(en, rollDamage(intent.value || 0), mult);
      if (mult !== 1) state.enemyIntentMult = 1;
      const hit = dealToPlayer(state, dmg);
      state.log.push(`${en.name} 对你造成 ${hit.dealt} 点伤${hit.absorbed > 0 ? `（真气抵消 ${hit.absorbed}）` : ''}`);
      break;
    }
    case 'charge': {
      // 蓄力第1段：充能，本回合不造成伤害
      en.charged = { damage: intent.value || 0 };
      state.log.push(`${en.name} 正在蓄力…（下回合释放）`);
      // 不推进 intentIndex：下回合同一位置释放后推进
      break;
    }
    case 'defend':
      en.block += intent.value || 0;
      break;
    case 'poison': {
      // 使玩家中毒（每回合掉血，逐回合递减，与玩家给敌人的毒一致）
      state.player.debuffs = state.player.debuffs || {};
      state.player.debuffs.poison = (state.player.debuffs.poison || 0) + (intent.value || 0);
      state.log.push(`${en.name} 使你中毒 ${intent.value}`);
      break;
    }
    case 'attackDown': {
      // 诅咒：降低玩家力量（可负），整场持续，不随回合递减
      state.player.power = (state.player.power || 0) - (intent.value || 0);
      state.log.push(`${en.name} 诅咒：你力量 -${intent.value}`);
      break;
    }
    case 'buff':
      break;
  }
  en.intentIndex += 1;
}

function dealToPlayer(state: CombatState, dmg: number): { dealt: number; absorbed: number } {
  const p = state.player;
  let remain = dmg;
  let absorbed = 0;
  if (p.block > 0) {
    absorbed = Math.min(p.block, remain);
    p.block -= absorbed;
    remain -= absorbed;
  }
  p.hp -= remain;
  if (p.hp < 0) p.hp = 0;
  return { dealt: dmg, absorbed };
}

function checkDeath(state: CombatState): void {
  if (state.enemy.hp <= 0) {
    state.over = true;
    state.result = 'win';
    state.log.push(`${state.enemy.name} 被击败！`);
    // 击杀最大生命增益（血颅蛊等）
    for (const c of state.playedThisTurn) {
      if (c.onKillGainMaxHp) {
        state.pendingMaxHpGain += c.onKillGainMaxHp;
        state.log.push(`${c.name} 击杀吞噬：永久生命上限 +${c.onKillGainMaxHp}`);
      }
    }
  } else if (state.player.hp <= 0) {
    state.over = true;
    state.result = 'lose';
    state.log.push('你陨落于蛊界…');
  }
}
