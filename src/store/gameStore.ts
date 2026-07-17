import { create } from 'zustand';
import type { Card, Enemy, GameEvent, GameMap, MapNode, Player, Rarity, Relic } from '../game/types';
import {
  CombatState,
  startCombat,
  playCard as combatPlayCard,
  endTurn as combatEndTurn,
  instantiateCard,
  applyUpgrade,
} from '../game/combat';
import { generateMap } from '../game/map';
import { playSfx } from '../audio/sfx';
import { STARTER_DECK, REWARD_POOL, IMMORTAL_POOL } from '../data/cards';
import { RELIC_DEFS } from '../data/relics';
import { EVENT_DEFS } from '../data/events';

export type Scene = 'title' | 'map' | 'battle' | 'reward' | 'event' | 'shop' | 'rest' | 'result';

interface GameStore {
  scene: Scene;
  map: GameMap | null;
  player: Player;
  combat: CombatState | null;
  currentNode: MapNode | null;
  rewardCards: Card[];
  rewardRelic: Relic | null;
  yuanGain: number;
  currentEvent: GameEvent | null;
  chapter: number;
  immortalTaken: string[]; // 已获得的仙蛊 defId（唯一性）
  relicsTaken: string[];   // 已获得的至宝 id（唯一性）
  resultWin: boolean;
  isFinalWin: boolean;     // 是否达成最终通关（击败最后一层大 boss）
  hiddenAvailable: boolean;// 是否可挑战隐藏秘境（第 3 层通关后随机触发）
  log: string;

  startGame: () => void;
  selectNode: (node: MapNode) => void;
  playHandCard: (handIndex: number) => void;
  endCombatTurn: () => void;
  chooseReward: (card: Card | null) => void;
  resolveEvent: (optionIndex: number) => void;
  buyCard: (card: Card) => void;
  buyRelic: (relic: Relic) => void;
  sellCard: (card: Card) => void;
  restHeal: () => void;
  restUpgrade: (card: Card) => void;
  forgeRelic: (relic: Relic) => { ok: boolean; msg: string; fail?: boolean; upgradedRelic?: Relic };
  leaveNode: () => void;
  nextChapter: () => void;
  enterHidden: () => void; // 进入隐藏秘境（第 4 层）
  restart: () => void;
}

// ===== 塔层数配置 =====
export const MAX_CHAPTER = 7;   // 常规层数上限（7 大关卡）
export const HIDDEN_CHAPTER = 8; // 隐藏秘境所在层（第 7 章通关后开启）
const HIDDEN_TRIGGER_RATE = 0.5; // 通关第 7 章后触发隐藏层的概率

// 章节 → Boss 列表（按设计文档 7 章对应小说人物，轮流出现）
const CHAPTER_BOSSES: Record<number, string[]> = {
  1: ['tian_he', 'gu_yue_yidai'],
  2: ['bai_ning_bing', 'tie_ruo_nan'],
  3: ['ying_wu_xie', 'jian_tian_ta_zhu'],
  4: ['ju_yang_yizhi', 'mo_yao_yizhi'],
  5: ['xue_hu_laozu', 'yuan_lian_yizhi'],
  6: ['long_gong'],
  7: ['xing_xiu_xianzun', 'ju_yang_xianzun', 'yue_tu_xianzun'],
};

function makeInitialPlayer(): Player {
  const deck = STARTER_DECK.map((id) => instantiateCard(id));
  // 开局直接获得仙蛊【春秋蝉】
  deck.push(instantiateCard('chun_qiu_chan'));
  return {
    maxHp: 75,
    hp: 75,
    energy: 3,
    block: 0,
    baseEnergy: 3,
    yuanStone: 30,
    deck,
    relics: [],
    attackBuff: 0,
  };
}

// 普通敌人池（按章节分层，越往后越凶）
function normalPoolFor(chapter: number): string[] {
  if (chapter <= 2) return ['gu_chong', 'yi_ren'];
  if (chapter <= 4) return ['xiong_yao', 'mo_xiu', 'gu_chong'];
  return ['xian_jiang', 'kuang_xiu', 'mo_xiu'];
}
// 精英敌人池（按章节分层）
function elitePoolFor(chapter: number): string[] {
  if (chapter <= 2) return ['huang_shou', 'huang_zhi'];
  if (chapter <= 4) return ['huang_shou_jin', 'huang_zhi_jin'];
  return ['xian_yi', 'huang_shou_jin'];
}

// 随机战斗敌人池（按章节难度）
function randomEnemyFor(chapter: number, isElite: boolean, isBoss: boolean): string {
  if (isBoss) {
    if (chapter >= HIDDEN_CHAPTER) return 'hun_dun_mu';   // 隐藏秘境·最终试炼
    const list = CHAPTER_BOSSES[chapter] || ['tian_he'];
    return list[Math.floor(Math.random() * list.length)];
  }
  if (isElite) {
    const pool = elitePoolFor(chapter);
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const pool = normalPoolFor(chapter);
  return pool[Math.floor(Math.random() * pool.length)];
}

export const useGame = create<GameStore>((set, get) => ({
  scene: 'title',
  map: null,
  player: makeInitialPlayer(),
  combat: null,
  currentNode: null,
  rewardCards: [],
  rewardRelic: null,
  yuanGain: 0,
  currentEvent: null,
  chapter: 1,
  immortalTaken: ['chun_qiu_chan'], // 开局已得【春秋蝉】，保证仙蛊唯一性
  relicsTaken: [],
  resultWin: false,
  isFinalWin: false,
  hiddenAvailable: false,
  log: '',

  startGame: () => {
    set({
      player: makeInitialPlayer(),
      map: generateMap(1),
      chapter: 1,
      immortalTaken: ['chun_qiu_chan'], // 开局已得【春秋蝉】，保证仙蛊唯一性
      relicsTaken: [],
      scene: 'map',
      combat: null,
      currentNode: null,
      resultWin: false,
      isFinalWin: false,
      hiddenAvailable: false,
    });
  },

  selectNode: (node) => {
    const { map } = get();
    if (!map) return;
    // 标记访问 & 进入对应场景
    const newMap = {
      ...map,
      rows: map.rows.map((row) =>
        row.map((n) => (n.id === node.id ? { ...n, visited: true } : n))
      ),
    };
    set({ map: newMap, currentNode: node });

    switch (node.type) {
      case 'battle':
      case 'elite':
      case 'boss': {
        const enemyId = randomEnemyFor(get().chapter, node.type === 'elite', node.type === 'boss');
        const combat = startCombat(get().player, enemyId, get().chapter);
        set({ combat, scene: 'battle' });
        break;
      }
      case 'event': {
        const ev = EVENT_DEFS[Math.floor(Math.random() * EVENT_DEFS.length)];
        set({ currentEvent: ev, scene: 'event' });
        break;
      }
      case 'shop': {
        set({ scene: 'shop' });
        break;
      }
      case 'rest': {
        set({ scene: 'rest' });
        break;
      }
    }
  },

  playHandCard: (handIndex) => {
    const { combat } = get();
    if (!combat) return;
    // 出牌前捕获卡牌，用于成功打出后触发绑定音效
    const card = combat.hand[handIndex];
    const ok = combatPlayCard(combat, handIndex);
    if (ok) {
      // 播放该牌绑定的音效（无绑定或文件缺失时静默跳过）
      playSfx(card?.sfx);
      // 同步玩家血量到全局
      set({ combat: { ...combat }, player: { ...get().player, hp: combat.player.hp, block: combat.player.block } });
      if (combat.over) finishCombat(set, get);
    }
  },

  endCombatTurn: () => {
    const { combat } = get();
    if (!combat) return;
    combatEndTurn(combat);
    set({ combat: { ...combat }, player: { ...get().player, hp: combat.player.hp, block: combat.player.block } });
    if (combat.over) finishCombat(set, get);
  },

  chooseReward: (card) => {
    const { player, rewardCards, rewardRelic, yuanGain, currentNode } = get();
    const newDeck = card ? [...player.deck, card] : player.deck;
    const newImmortal = card?.isImmortal && card.defId ? [...get().immortalTaken, card.defId] : get().immortalTaken;
    const newRelics = rewardRelic ? [...player.relics, rewardRelic] : player.relics;
    const newRelicTaken = rewardRelic ? [...get().relicsTaken, rewardRelic.id] : get().relicsTaken;
    set({
      player: {
        ...player,
        deck: newDeck,
        relics: newRelics,
        yuanStone: player.yuanStone + yuanGain,
        maxHp: player.maxHp + (rewardRelic?.hpBonus || 0),
        hp: player.hp + (rewardRelic?.hpBonus || 0),
      },
      immortalTaken: newImmortal,
      relicsTaken: newRelicTaken,
    });
    // 进入下一节点或章节
    advanceAfterNode(set, get, currentNode);
  },

  resolveEvent: (optionIndex) => {
    const { currentEvent, player } = get();
    if (!currentEvent) return;
    const opt = currentEvent.options[optionIndex];
    const res = opt.result;
    let newPlayer = { ...player };
    let addCard: Card | null = null;
    let newRelic: Relic | null = null;
    let msg = res.text;

    if (res.yuanStone) newPlayer.yuanStone += res.yuanStone;
    if (res.hp) newPlayer.hp = Math.max(0, Math.min(newPlayer.maxHp, newPlayer.hp + res.hp));
    if (res.maxHp) {
      newPlayer.maxHp += res.maxHp;
      newPlayer.hp += res.maxHp;
    }
    if (res.addCard) {
      const defId = res.addCard === 'random'
        ? REWARD_POOL[Math.floor(Math.random() * REWARD_POOL.length)]
        : res.addCard;
      addCard = instantiateCard(defId);
      newPlayer.deck = [...newPlayer.deck, addCard];
    }
    if (res.randomRelic || res.addRelic) {
      // 事件随机至宝：偏向玩家牌组中的流派
      const playerSchools = new Set(player.deck.map((c) => c.school));
      const pool = Object.values(RELIC_DEFS).filter((r) => !get().relicsTaken.includes(r.id));
      const matching = pool.filter((r) => !r.school || playerSchools.has(r.school));
      const effectivePool = matching.length > 0 ? matching : pool;
      const pick = res.addRelic
        ? RELIC_DEFS[res.addRelic]
        : effectivePool[Math.floor(Math.random() * effectivePool.length)];
      if (pick) {
        newRelic = pick;
        newPlayer.relics = [...newPlayer.relics, pick];
      }
    }
    set({
      player: newPlayer,
      relicsTaken: newRelic ? [...get().relicsTaken, newRelic.id] : get().relicsTaken,
      log: msg,
    });
    advanceAfterNode(set, get, get().currentNode);
  },

  buyCard: (card) => {
    const { player } = get();
    const price = cardRankPrice(card);
    if (player.yuanStone < price) return;
    set({
      player: {
        ...player,
        yuanStone: player.yuanStone - price,
        deck: card.isImmortal ? player.deck : [...player.deck, card],
        relics: card.isImmortal ? [...player.relics, ...[]] : player.relics,
      },
      immortalTaken: card.isImmortal && card.defId ? [...get().immortalTaken, card.defId] : get().immortalTaken,
    });
  },

  buyRelic: (relic) => {
    const { player } = get();
    const price = 50;
    if (player.yuanStone < price || get().relicsTaken.includes(relic.id)) return;
    set({
      player: {
        ...player,
        yuanStone: player.yuanStone - price,
        relics: [...player.relics, relic],
        maxHp: player.maxHp + (relic.hpBonus || 0),
        hp: player.hp + (relic.hpBonus || 0),
      },
      relicsTaken: [...get().relicsTaken, relic.id],
    });
  },

  sellCard: (card) => {
    const { player } = get();
    if (card.isImmortal) return; // 仙蛊唯一，不可出售
    if (player.deck.length <= 1) return; // 至少保留一张蛊虫
    const price = cardSellPrice(card);
    set({
      player: {
        ...player,
        yuanStone: player.yuanStone + price,
        deck: player.deck.filter((c) => c.id !== card.id),
      },
    });
  },

  restHeal: () => {
    const { player } = get();
    set({ player: { ...player, hp: Math.min(player.maxHp, player.hp + Math.ceil(player.maxHp * 0.3)) } });
    advanceAfterNode(set, get, get().currentNode);
  },

  restUpgrade: (card) => {
    const { player } = get();
    const upgraded = applyUpgrade(card, card.upgrade || {});
    set({
      player: { ...player, deck: player.deck.map((c) => (c.id === card.id ? upgraded : c)) },
    });
    advanceAfterNode(set, get, get().currentNode);
  },

  forgeRelic: (relic) => {
    const { player } = get();
    // 检查是否可锻造
    if (!relic.maxRarity || !relic.forgeCost) return { ok: false, msg: '该至宝无法锻造升级。' };
    if (relic.rarity === relic.maxRarity) return { ok: false, msg: '已达最高稀有度。' };
    if (player.yuanStone < relic.forgeCost) return { ok: false, msg: `元石不足，需要 ${relic.forgeCost} 元石。` };
    
    // 消耗元石
    const newYuanStone = player.yuanStone - relic.forgeCost;
    
    // 根据当前稀有度计算成功率
    const successRate = forgeSuccessRate(relic.rarity);
    const success = Math.random() < successRate;
    
    if (!success) {
      // 失败：只扣元石，至宝不变
      set({ player: { ...player, yuanStone: newYuanStone } });
      return { ok: false, msg: `锻造失败！${relic.name} 完好无损。`, fail: true };
    }
    
    // 成功：升级稀有度并增强效果
    const nextRarity = rarityUpgrade(relic.rarity);
    const upgraded = upgradeRelic(relic, nextRarity);
    set({
      player: {
        ...player,
        yuanStone: newYuanStone,
        relics: player.relics.map((r) => (r.id === relic.id ? upgraded : r)),
        maxHp: player.maxHp + (upgraded.hpBonus || 0) - (relic.hpBonus || 0),
        hp: Math.min(player.maxHp + (upgraded.hpBonus || 0) - (relic.hpBonus || 0), player.hp + (upgraded.hpBonus || 0) - (relic.hpBonus || 0)),
      },
    });
    return { ok: true, msg: `锻造成功！${relic.name} 已升为 ${rarityLabel(nextRarity)}。`, upgradedRelic: upgraded };
  },

  leaveNode: () => {
    advanceAfterNode(set, get, get().currentNode);
  },

  nextChapter: () => {
    const ch = get().chapter + 1;
    if (ch > MAX_CHAPTER) return; // 已达层数上限，不再生成常规新层
    set({ map: generateMap(ch), chapter: ch, scene: 'map', currentNode: null, resultWin: false });
  },

  enterHidden: () => {
    // 进入隐藏秘境（第 4 层），仅一条通往最强 boss 的路径
    set({
      map: generateMap(HIDDEN_CHAPTER),
      chapter: HIDDEN_CHAPTER,
      scene: 'map',
      currentNode: null,
      resultWin: false,
      isFinalWin: false,
      hiddenAvailable: false,
    });
  },

  restart: () => {
    set({ scene: 'title', map: null, combat: null, currentNode: null, resultWin: false, isFinalWin: false, hiddenAvailable: false });
  },
}));

// 战斗结束后处理奖励
function finishCombat(
  set: (partial: Partial<GameStore>) => void,
  get: () => GameStore
) {
  const { combat, currentNode, player } = get();
  if (!combat) return;
  if (combat.result === 'lose') {
    set({ scene: 'result', resultWin: false });
    return;
  }
  // 胜利：生成奖励
  const isBoss = currentNode?.type === 'boss';
  const isElite = currentNode?.type === 'elite';
  // 至宝：战斗胜利回血
  const heal = player.relics.reduce((s, r) => s + (r.healOnWin || 0), 0);
  const newPlayer = heal ? { ...player, hp: Math.min(player.maxHp, player.hp + heal) } : player;
  const rewardCards = pickRewardCards(3, get().immortalTaken, isElite || isBoss);
  let rewardRelic: Relic | null = null;
  if (isElite || isBoss) {
    // 至宝奖励池：通用至宝 + 玩家牌组中的流派专属至宝（70%概率出与玩家流派匹配的）
    const playerSchools = new Set(player.deck.map((c) => c.school));
    const pool = Object.values(RELIC_DEFS).filter((r) => !get().relicsTaken.includes(r.id));
    const matching = pool.filter((r) => !r.school || playerSchools.has(r.school));
    const general = pool.filter((r) => !r.school);
    // 优先从匹配池选，其次从通用池
    const effectivePool = matching.length > 0 ? matching : general;
    if (effectivePool.length) {
      rewardRelic = effectivePool[Math.floor(Math.random() * effectivePool.length)];
    }
  }
  const baseYuan = isBoss ? 40 : isElite ? 25 : 12;
  const chapterBonus = Math.round((get().chapter - 1) * 4); // 章节越高元石越多
  const yuanGain = baseYuan + chapterBonus + (player.relics.some((r) => r.id === 'hun_jing') ? 8 : 0);
  set({ player: newPlayer, rewardCards, rewardRelic, yuanGain, scene: 'reward' });
}

function pickRewardCards(n: number, immortalTaken: string[], allowImmortal: boolean): Card[] {
  const cards: Card[] = [];
  const used = new Set<string>();
  // 小概率给仙蛊（精英/BOSS）
  if (allowImmortal && Math.random() < 0.4) {
    const avail = IMMORTAL_POOL.filter((id) => !immortalTaken.includes(id));
    if (avail.length) {
      const id = avail[Math.floor(Math.random() * avail.length)];
      cards.push(instantiateCard(id));
      used.add(id);
    }
  }
  while (cards.length < n) {
    const id = REWARD_POOL[Math.floor(Math.random() * REWARD_POOL.length)];
    if (used.has(id)) continue;
    used.add(id);
    cards.push(instantiateCard(id));
  }
  return cards;
}

function cardRankPrice(card: Card): number {
  const map: Record<string, number> = { common: 25, uncommon: 40, rare: 60, epic: 90, legendary: 150 };
  return map[card.rarity] || 40;
}

// 卖蛊虫回收价（低于买入价）
function cardSellPrice(card: Card): number {
  const base: Record<string, number> = { common: 12, uncommon: 20, rare: 30, epic: 45, legendary: 70 };
  return Math.max(5, (base[card.rarity] || 20) + (card.rank - 1) * 2);
}

// ===== 至宝锻造 =====

// 稀有度升级链
const RARITY_ORDER: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

// 稀有度标签
export function rarityLabel(r: Rarity): string {
  const map: Record<string, string> = { common: '凡', uncommon: '异', rare: '珍', epic: '极', legendary: '仙' };
  return map[r] || r;
}

// 稀有度升级：返回下一级
function rarityUpgrade(r: Rarity): Rarity {
  const idx = RARITY_ORDER.indexOf(r);
  if (idx < 0 || idx >= RARITY_ORDER.length - 1) return r;
  return RARITY_ORDER[idx + 1];
}

// 锻造成功率：稀有度越高越容易失败
function forgeSuccessRate(r: Rarity): number {
  const map: Record<string, number> = { common: 0.80, uncommon: 0.65, rare: 0.50, epic: 0.30, legendary: 0 };
  return map[r] || 0.5;
}

// 升级至宝：稀有度升一级，效果增强
function upgradeRelic(relic: Relic, nextRarity: Rarity): Relic {
  const multiplier = rarityForgeMultiplier(nextRarity);
  const upgraded: Relic = {
    ...relic,
    rarity: nextRarity,
    name: relic.name.replace(/^\[.*\]\s*/, ''),
  };
  
  // 按稀有度等级加前缀
  const prefixMap: Record<string, string> = { common: '', uncommon: '[异] ', rare: '[珍] ', epic: '[极] ', legendary: '[仙] ' };
  upgraded.name = (prefixMap[nextRarity] || '') + upgraded.name;
  
  // 增强数值
  if (relic.energyBonus) upgraded.energyBonus = Math.round(relic.energyBonus * multiplier);
  if (relic.drawBonus) upgraded.drawBonus = Math.round(relic.drawBonus * multiplier);
  if (relic.hpBonus) upgraded.hpBonus = Math.round(relic.hpBonus * multiplier);
  if (relic.blockOnTurn) upgraded.blockOnTurn = Math.round(relic.blockOnTurn * multiplier);
  if (relic.healOnWin) upgraded.healOnWin = Math.round(relic.healOnWin * multiplier);
  if (relic.schoolDamageOnPlay) upgraded.schoolDamageOnPlay = Math.round(relic.schoolDamageOnPlay * multiplier);
  if (relic.schoolAttackBonus) upgraded.schoolAttackBonus = Math.round(relic.schoolAttackBonus * multiplier);
  if (relic.schoolDefendBonus) upgraded.schoolDefendBonus = Math.round(relic.schoolDefendBonus * multiplier);
  if (relic.schoolDrawBonus) upgraded.schoolDrawBonus = Math.round(relic.schoolDrawBonus * multiplier);
  if (relic.schoolEnergyDiscount) upgraded.schoolEnergyDiscount = Math.round(relic.schoolEnergyDiscount * multiplier);
  if (relic.schoolHealOnPlay) upgraded.schoolHealOnPlay = Math.round(relic.schoolHealOnPlay * multiplier);
  if (relic.schoolBlockOnCombo) upgraded.schoolBlockOnCombo = Math.round(relic.schoolBlockOnCombo * multiplier);
  
  // 更新描述
  upgraded.desc = buildRelicDesc(upgraded);
  
  return upgraded;
}

// 锻造倍率：根据目标稀有度
function rarityForgeMultiplier(r: Rarity): number {
  const map: Record<string, number> = { common: 1, uncommon: 1.4, rare: 1.8, epic: 2.4, legendary: 3.2 };
  return map[r] || 1;
}

// 根据升级后至宝生成描述
function buildRelicDesc(relic: Relic): string {
  const parts: string[] = [];
  if (relic.energyBonus) parts.push(`真元 +${relic.energyBonus}`);
  if (relic.drawBonus) parts.push(`多抽 ${relic.drawBonus} 张牌`);
  if (relic.hpBonus) parts.push(`生命上限 +${relic.hpBonus}`);
  if (relic.blockOnTurn) parts.push(`每回合 +${relic.blockOnTurn} 真气`);
  if (relic.healOnWin) parts.push(`胜利回复 ${relic.healOnWin} 点生命`);
  if (relic.schoolDamageOnPlay) parts.push(`${relic.school || ''}蛊虫打出 +${relic.schoolDamageOnPlay} 伤`);
  if (relic.schoolAttackBonus) parts.push(`${relic.school || ''}蛊虫伤害 +${relic.schoolAttackBonus}%`);
  if (relic.schoolDefendBonus) parts.push(`${relic.school || ''}蛊虫护盾 +${relic.schoolDefendBonus}%`);
  if (relic.schoolDrawBonus) parts.push(`${relic.school || ''}蛊虫打出抽 ${relic.schoolDrawBonus} 张`);
  if (relic.schoolEnergyDiscount) parts.push(`${relic.school || ''}蛊虫真元 -${relic.schoolEnergyDiscount}`);
  if (relic.schoolHealOnPlay) parts.push(`${relic.school || ''}蛊虫打出回复 ${relic.schoolHealOnPlay} 血`);
  if (relic.schoolBlockOnCombo) parts.push(`${relic.school || ''}杀招联动 +${relic.schoolBlockOnCombo} 真气`);
  const triggerMap: Record<string, string> = { combatStart: '每场战斗首回合', turnStart: '每回合开始时', passive: '常驻' };
  const trigger = triggerMap[relic.trigger] || '';
  return parts.length ? `${trigger ? trigger + '，' : ''}${parts.join('，')}。` : relic.desc;
}

// 节点处理完毕后：回到地图，或章节通关（boss 后），或死亡
function advanceAfterNode(
  set: (partial: Partial<GameStore>) => void,
  get: () => GameStore,
  node: MapNode | null
) {
  const { currentNode, player } = get();
  if (player.hp <= 0) {
    set({ scene: 'result', resultWin: false });
    return;
  }
  if (currentNode?.type === 'boss') {
    const chapter = get().chapter;
    if (chapter >= HIDDEN_CHAPTER) {
      // 隐藏秘境通关 → 真·最终通关（超脱三界）
      set({ scene: 'result', resultWin: true, isFinalWin: true, hiddenAvailable: false });
      return;
    }
    if (chapter >= MAX_CHAPTER) {
      // 第 7 章终极通关 → 最终通关，并随机开启隐藏秘境（混沌蛊母试炼）
      const hidden = Math.random() < HIDDEN_TRIGGER_RATE;
      set({ scene: 'result', resultWin: true, isFinalWin: true, hiddenAvailable: hidden });
      return;
    }
    // 前六章：普通章节通关 → 可进入下一层
    set({ scene: 'result', resultWin: true, isFinalWin: false, hiddenAvailable: false });
    return;
  }
  // 保留 currentNode（已访问），让地图基于其 next 连线推进；
  // 只清除战斗/奖励临时态，回到地图继续向上爬
  set({ scene: 'map', combat: null, rewardCards: [], rewardRelic: null });
}

// 导出供 UI 使用价格等信息
export { cardRankPrice, cardSellPrice };
