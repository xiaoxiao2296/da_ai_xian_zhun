import { create } from 'zustand';
import type { Card, Enemy, GameEvent, GameMap, MapNode, Player, Rarity, Relic, Perk, LevelUpOption, LevelUpHistoryEntry } from '../game/types';
import {
  CombatState,
  startCombat,
  playCard as combatPlayCard,
  endTurn as combatEndTurn,
  currentIntent,
  instantiateCard,
  applyUpgrade,
  hashId,
  useKillerMove as combatUseKillerMove,
  immortalEssenceCap,
} from '../game/combat';
import { generateMap } from '../game/map';
import { playCardSfx, playSfx } from '../audio/sfx';
import { getRewardPool, getImmortalPool, CARD_DEFS } from '../data/cards';
import { RELIC_DEFS } from '../data/relics';
import { EVENT_DEFS } from '../data/events';
import { SETTINGS } from '../data/settings';
import { MAX_LEVEL, expToNext, EXP_REWARD } from '../game/leveling';
import { applyPerk, rollLevelUpOptions, perkHealOnWin } from '../data/perks';
import { preloadImages } from '../utils/assetUrl';

export type Scene = 'title' | 'map' | 'battle' | 'reward' | 'event' | 'shop' | 'rest' | 'result' | 'config' | 'levelup';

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
  levelUpChoices: LevelUpOption[]; // 突破 2 选 1 选项（被动突破或主动仙道杀招）
  postLevelScene: Scene;         // 选择突破后返回的场景
  postLevelAdvance: boolean;     // 选择突破后是否走 advanceAfterNode
  chapter: number;
  immortalTaken: string[]; // 已获得的仙蛊 defId（唯一性）
  killerTaken: string[];   // 已获得的仙道杀招 id（唯一性）
  relicsTaken: string[];   // 已获得的至宝 id（唯一性）
  resultWin: boolean;
  isFinalWin: boolean;     // 是否达成最终通关（击败最后一层大 boss）
  hiddenAvailable: boolean;// 是否可挑战隐藏秘境（第 3 层通关后随机触发）
  log: string;
  eventReward: { card?: Card; relic?: Relic; msg: string } | null; // 奇遇获得的蛊虫/至宝（确认窗口展示，未正式入组）
  configReturn: Scene;     // 从「设置 → 配置工具」进入配置界面前的场景，关闭配置后据此返回
  cardShake: boolean;      // 选中卡牌是否播放抖动动态（设置可关）
  setCardShake: (v: boolean) => void;
  showSettings: boolean;
  setShowSettings: (v: boolean) => void;
  toast: string | null;       // 战斗内瞬时提示（如空放「催动失败」），由场景定时清除
  setToast: (v: string | null) => void;
  clickLocked: boolean;       // 全局点击锁：true 时所有鼠标点击无效，防快速双击误触
  lockClicks: (ms: number) => void; // 锁定点击 N 毫秒

  startGame: () => void;
  selectNode: (node: MapNode) => void;
  playHandCard: (handIndex: number) => void;
  endCombatTurn: () => void;
  chooseReward: (card: Card | null) => void;
  chooseLevelUp: (optionId: string) => void;
  useKillerMove: (kmId: string) => void;
  acceptRelic: () => void;
  resolveEvent: (optionIndex: number) => void;
  buyCard: (card: Card) => void;
  buyRelic: (relic: Relic) => void;
  sellCard: (card: Card) => void;
  restHeal: () => void;
  restUpgrade: (card: Card) => void;
  leaveNode: () => void;
  nextChapter: () => void;
  enterHidden: () => void; // 进入隐藏秘境（第 4 层）
  restart: () => void;
  restartBattle: () => void; // 本场重开：重新进入当前战斗
  restartGame: () => void;   // 本局重开：放弃当前进度，回到标题
  openConfig: () => void;  // 从「设置 → 配置工具」进入配置界面（记录返回场景）
  dismissEventReward: (skip: boolean) => void; // 奇遇奖励确认：收下(false)或跳过(true)奖励后结算经验并推进
  committedBattleNode: string | null; // 已选择但未完成的节点 ID（战斗/商店/休整/奇遇通用；存档恢复后，地图据此隐藏兄弟节点并允许重入）
  preCombatHp: number | null;        // 进战前玩家血量快照（「本场重开」时恢复，避免血量被战斗扣减后无法回到进战前状态）
  hasSave: boolean;         // 是否存在可读取的存档（标题界面据此显示读档按钮）
  loadGame: () => void;     // 从存档恢复进度
  clearSave: () => void;    // 清除存档
}

// ===== 存档 / 读档（localStorage）=====
// 存档时机：每进入下一层（回到地图决策点 / 开启新章）后自动写入；
// 战斗中的临时态（combat）不持久化，读档始终回到地图决策点，保证状态一致、可恢复。
const SAVE_KEY = 'daaixianzun.save.v1';

interface SaveSnapshot {
  version: number;
  scene: Scene;
  map: GameMap | null;
  player: Player;
  currentNode: MapNode | null;
  committedBattleNode: string | null;
  rewardCards: Card[];
  rewardRelic: Relic | null;
  yuanGain: number;
  currentEvent: GameEvent | null;
  chapter: number;
  immortalTaken: string[];
  killerTaken: string[];
  relicsTaken: string[];
  resultWin: boolean;
  isFinalWin: boolean;
  hiddenAvailable: boolean;
  log: string;
  levelUpHistory: LevelUpHistoryEntry[];
}

function buildSnapshot(s: GameStore): SaveSnapshot {
  return {
    version: 1,
    scene: s.scene,
    map: s.map,
    player: s.player,
    currentNode: s.currentNode,
    committedBattleNode: s.committedBattleNode,
    rewardCards: s.rewardCards,
    rewardRelic: s.rewardRelic,
    yuanGain: s.yuanGain,
    currentEvent: s.currentEvent,
    chapter: s.chapter,
    immortalTaken: s.immortalTaken,
    killerTaken: s.killerTaken,
    relicsTaken: s.relicsTaken,
    resultWin: s.resultWin,
    isFinalWin: s.isFinalWin,
    hiddenAvailable: s.hiddenAvailable,
    log: s.log,
    levelUpHistory: s.player.levelUpHistory ?? [],
  };
}

function saveGameState(s: GameStore) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(buildSnapshot(s)));
  } catch (e) {
    console.warn('[存档] 写入失败', e);
  }
}

function loadSavedState(): SaveSnapshot | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as SaveSnapshot;
    if (!data || data.version !== 1) return null;
    return data;
  } catch {
    return null;
  }
}

function clearSavedState() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* 忽略：隐私模式或配额已满时不阻断游戏 */
  }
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
  const cardIds = new Set(Object.keys(CARD_DEFS));
  const deck = SETTINGS.startingDeck
    .filter((id) => {
      if (!cardIds.has(id)) {
        console.warn(`[settings] 初始牌组含未知卡牌 defId: ${id}，已忽略`);
        return false;
      }
      return true;
    })
    .map((id) => instantiateCard(id));

  const relics = SETTINGS.startingRelics
    .filter((id) => {
      if (!RELIC_DEFS[id]) {
        console.warn(`[settings] 初始至宝含未知 id: ${id}，已忽略`);
        return false;
      }
      return true;
    })
    .map((id) => RELIC_DEFS[id]);

  // 初始牌组里的仙蛊直接计入唯一性约束，避免后续奖励重复发放
  return {
    runSeed: Date.now() + Math.floor(Math.random() * 1000000),
    maxHp: 75,
    hp: 75,
    energy: 3,
    block: 0,
    baseEnergy: 3,
    yuanStone: 30,
    deck,
    relics,
    attackBuff: 0,
    level: 0,
    exp: 0,
    perks: [],
    killerMoves: [],
    immortalEssence: 0,
    essenceCap: 0,
    lastBattleSeed: undefined,
    levelUpHistory: [],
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
  hasSave: loadSavedState() !== null,
  map: null,
  player: makeInitialPlayer(),
  combat: null,
  currentNode: null,
  committedBattleNode: null,
  preCombatHp: null,
  rewardCards: [],
  rewardRelic: null,
  levelUpChoices: [],
  postLevelScene: 'map',
  postLevelAdvance: false,
  yuanGain: 0,
  currentEvent: null,
  chapter: 1,
  immortalTaken: ['chun_qiu_chan'], // 开局已得【春秋蝉】，保证仙蛊唯一性
  killerTaken: [],
  relicsTaken: [],
  resultWin: false,
  isFinalWin: false,
  hiddenAvailable: false,
  log: '',
  eventReward: null,
  configReturn: 'title',
  cardShake: true,
  setCardShake: (v: boolean) => set({ cardShake: v }),
  showSettings: false,
  setShowSettings: (v: boolean) => set({ showSettings: v }),
  toast: null,
  setToast: (v: string | null) => set({ toast: v }),
  clickLocked: false,
  lockClicks: (ms: number) => {
    set({ clickLocked: true });
    setTimeout(() => set({ clickLocked: false }), ms);
  },

  startGame: () => {
    const player = makeInitialPlayer();
    const immortalTaken = player.deck.filter((c) => c.isImmortal).map((c) => c.defId);
    // 新游戏开局部署旧存档：避免标题界面残留指向旧局的读档按钮
    clearSavedState();
    set({
      player,
      map: generateMap(1),
      chapter: 1,
      immortalTaken, // 初始牌组里的仙蛊计入唯一性约束
      killerTaken: [],
      relicsTaken: [],
      scene: 'map',
      combat: null,
      currentNode: null,
      committedBattleNode: null,
      rewardCards: [],
      rewardRelic: null,
      yuanGain: 0,
      currentEvent: null,
      log: '',
      resultWin: false,
      isFinalWin: false,
      hiddenAvailable: false,
      // 第一层地图决策点即写入存档点（与「进入下一层后自动写入」一致），
      // 确保进入第一层（含首战）前已存在存档，刷新可直接「少年归」回本层决策点
      hasSave: true,
    });
    saveGameState(get());
    playSfx('start.mp3'); // 主界面进入游戏音效
  },

  selectNode: (node) => {
    const { map } = get();
    if (!map) return;
    get().lockClicks(500); // 防地图节点快速双击误触

    // 标记访问 & 进入对应场景
    const newMap = {
      ...map,
      rows: map.rows.map((row) =>
        row.map((n) => (n.id === node.id ? { ...n, visited: true } : n))
      ),
    };
    const update: Partial<GameStore> = { map: newMap, currentNode: node };
    // 标记已选节点（战斗/商店/休整/奇遇通用）：读档恢复后兄弟节点隐藏、仅本节点可重入
    update.committedBattleNode = node.id;
    set(update);
    // 进入节点前统一写存档：快照为 map 场景 + committedBattleNode，
    // 读档回地图、隔离兄弟节点、仅本节点可重入（战斗/商店/休整/奇遇一致）
    saveGameState(get());

    switch (node.type) {
      case 'battle':
      case 'elite':
      case 'boss': {
        const { player, chapter } = get();
        const enemyId = randomEnemyFor(chapter, node.type === 'elite', node.type === 'boss');
        let seed = (player.runSeed + hashId(node.id)) >>> 0;
        // 确保本层战斗的卡牌洗牌顺序与上一层不一致
        if (player.lastBattleSeed !== undefined && seed === player.lastBattleSeed) {
          seed = (seed + 1) >>> 0;
        }
        const combat = startCombat(player, enemyId, chapter, seed);
        // 进战前预加载牌组涉及的卡面图，避免战斗里立绘逐个拉取显得加载慢
        preloadImages(player.deck.map((c) => c.art));
        // 记录进战前血量快照，供「本场重开」恢复；仙元 6 转前恒为 0，6 转起跨战斗携带（由 advanceAfterNode 每节点 +1 恢复）
        set({ combat, scene: 'battle', player: { ...player, lastBattleSeed: seed, immortalEssence: player.level >= 6 ? Math.min(player.immortalEssence, immortalEssenceCap(player.level) + (player.essenceCap || 0)) : 0 }, preCombatHp: player.hp, hasSave: true });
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
      // 播放该牌类别对应的音效（攻击/防御/恢复，仙蛊专属音效保持；无匹配则静默跳过）
      playCardSfx(card);
      // 同步玩家血量到全局；空放（哑火）时弹「催动失败」瞬时提示
      set({
        combat: { ...combat },
        player: { ...get().player, hp: combat.player.hp, block: combat.player.block, maxHp: combat.player.maxHp },
        toast: combat.lastDud ? '催动失败' : get().toast,
      });
      if (combat.over) finishCombat(set, get);
    }
  },

  endCombatTurn: () => {
    const { combat } = get();
    if (!combat) return;
    get().lockClicks(500); // 防快速双击误触
    // 敌人本轮意图（攻击/蓄力/防御）
    const intent = currentIntent(combat.enemy);
    const enemyAttacks = intent.type === 'attack' || intent.type === 'charge';
    const enemyDefends = intent.type === 'defend';
    combatEndTurn(combat);
    if (!combat.over) {
      if (enemyAttacks) playSfx('gong_ji.mp3');
      else if (enemyDefends) playSfx('fang_yu.mp3');
    }
    set({ combat: { ...combat }, player: { ...get().player, hp: combat.player.hp, block: combat.player.block, maxHp: combat.player.maxHp } });
    if (combat.over) finishCombat(set, get);
  },

    chooseLevelUp: (optionId) => {
      const { levelUpChoices, player } = get();
      const opt = levelUpChoices.find((o) => (o.kind === 'perk' ? o.perk.id : o.move.id) === optionId);
      if (!opt) return;
      let updated = player;
      let toast = '';
      if (opt.kind === 'perk') {
        updated = applyPerk(player, opt.perk);
        toast = `获得突破 · ${opt.perk.name}`;
      } else {
        updated = { ...player, killerMoves: [...(player.killerMoves ?? []), opt.move.id] };
        toast = `获得仙道杀招 · ${opt.move.name}`;
      }
      // 记录转数晋升历史
      updated = { ...updated, levelUpHistory: [...(updated.levelUpHistory ?? []), { level: updated.level, option: opt }] };
      const { postLevelAdvance, postLevelScene, currentNode, killerTaken } = get();
      set({
        player: updated,
        levelUpChoices: [],
        killerTaken: opt.kind === 'killer' ? [...killerTaken, opt.move.id] : killerTaken,
        postLevelScene: 'map',
        postLevelAdvance: false,
        toast,
      });
      if (postLevelAdvance) {
        advanceAfterNode(set, get, currentNode);
      } else {
        set({ scene: postLevelScene });
      }
    },

    useKillerMove: (kmId) => {
      const { combat } = get();
      if (!combat) return;
      const ok = combatUseKillerMove(combat, kmId);
      if (!ok) return;
      set({
        combat: { ...combat },
        player: { ...get().player, hp: combat.player.hp, block: combat.player.block, maxHp: combat.player.maxHp, immortalEssence: combat.player.immortalEssence },
      });
      if (combat.over) finishCombat(set, get);
    },

    chooseReward: (card) => {
      const { player, yuanGain, currentNode, rewardRelic } = get();
      // 跳过奖励（card 为 null）：直接退出打扫残局
      if (!card) {
        set({ rewardCards: [], rewardRelic: null });
        advanceAfterNode(set, get, currentNode);
        return;
      }
      const newDeck = [...player.deck, card];
      const newImmortal = card.isImmortal && card.defId ? [...get().immortalTaken, card.defId] : get().immortalTaken;
      // 获取一张蛊虫后，其余蛊虫消失；若仍有至宝未炼化则不退出（仅「跳过奖励」可退出）
      const stillHasRelic = !!rewardRelic;
      set({
        player: {
          ...player,
          deck: newDeck,
          yuanStone: player.yuanStone + yuanGain,
        },
        immortalTaken: newImmortal,
        rewardCards: [],
      });
      if (!stillHasRelic) {
        advanceAfterNode(set, get, currentNode);
      }
    },
    acceptRelic: () => {
      const { player, rewardRelic, rewardCards, currentNode } = get();
      if (!rewardRelic) return;
      // 炼化至宝后，若仍有蛊虫可选则不退出（仅「跳过奖励」可退出）
      const stillHasCards = rewardCards.length > 0;
      set({
        player: {
          ...player,
          relics: [...player.relics, rewardRelic],
          maxHp: player.maxHp + (rewardRelic.hpBonus || 0),
          hp: player.hp + (rewardRelic.hpBonus || 0),
        },
        relicsTaken: [...get().relicsTaken, rewardRelic.id],
        rewardRelic: null,
      });
      if (!stillHasCards) {
        advanceAfterNode(set, get, currentNode);
      }
    },

  resolveEvent: (optionIndex) => {
    const { currentEvent, player } = get();
    if (!currentEvent) return;
    const opt = currentEvent.options[optionIndex];
    const res = opt.result;
    let newPlayer = { ...player };
    let addCard: Card | null = null;
    let newRelic: Relic | null = null;
    const msg = res.text;

    // 非奖励类效果（元石/生命）立即生效
    if (res.yuanStone) newPlayer.yuanStone += res.yuanStone;
    if (res.hp) newPlayer.hp = Math.max(0, Math.min(newPlayer.maxHp, newPlayer.hp + res.hp));
    if (res.maxHp) {
      newPlayer.maxHp += res.maxHp;
      newPlayer.hp += res.maxHp;
    }
    // 蛊虫/至宝先不直接入组，交由确认窗口展示（玩家可「跳过奖励」放弃）
    if (res.addCard) {
      let defId = res.addCard === 'random'
        ? getRewardPool()[Math.floor(Math.random() * getRewardPool().length)]
        : res.addCard;
      // 指定 defId 需在 CARD_DEFS 中存在，否则安全跳过（避免 instantiateCard 抛错崩溃）
      if (!CARD_DEFS[defId]) {
        if (res.addCard !== 'random') console.warn(`[event] 奇遇引用了未知卡牌 defId: ${defId}，已忽略奖励`);
        defId = '';
      }
      if (defId) addCard = instantiateCard(defId);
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
      if (pick) newRelic = pick;
    }
    if (addCard || newRelic) {
      // 有待领取的奖励 → 弹出确认窗口，展示具体获得的蛊虫/至宝
      set({
        player: newPlayer,
        eventReward: { card: addCard ?? undefined, relic: newRelic ?? undefined, msg },
        log: msg,
      });
    } else {
      // 无蛊虫/至宝奖励 → 直接结算经验并推进
      set({ player: newPlayer, log: msg });
      finalizeEvent(set, get);
    }
  },

  dismissEventReward: (skip) => {
    const { eventReward, player, relicsTaken, immortalTaken } = get();
    // 无奖励时（理论上不会发生，保险）直接结算
    if (!eventReward) { finalizeEvent(set, get); return; }
    let updated = player;
    let newRelicsTaken = relicsTaken;
    let newImmortalTaken = immortalTaken;
    if (!skip) {
      // 收下：正式将蛊虫/至宝纳入牌组/至宝（更新唯一性约束）
      if (eventReward.card) {
        updated = { ...updated, deck: [...updated.deck, eventReward.card] };
        if (eventReward.card.isImmortal && eventReward.card.defId) {
          newImmortalTaken = [...newImmortalTaken, eventReward.card.defId];
        }
      }
      if (eventReward.relic) {
        updated = {
          ...updated,
          relics: [...updated.relics, eventReward.relic],
          maxHp: updated.maxHp + (eventReward.relic.hpBonus || 0),
          hp: updated.hp + (eventReward.relic.hpBonus || 0),
        };
        newRelicsTaken = [...newRelicsTaken, eventReward.relic.id];
      }
    }
    set({
      player: updated,
      eventReward: null,
      relicsTaken: newRelicsTaken,
      immortalTaken: newImmortalTaken,
    });
    // 收下/跳过奖励后统一结算突破经验并推进节点
    finalizeEvent(set, get);
  },

  buyCard: (card) => {
    const { player } = get();
    const price = cardRankPrice(card);
    if (player.yuanStone < price) return;
    // 仙蛊唯一：已拥有的仙蛊不可再买（与 shop 的 can 判断保持一致）
    if (card.isImmortal && get().immortalTaken.includes(card.defId)) return;
    set({
      player: {
        ...player,
        yuanStone: player.yuanStone - price,
        deck: [...player.deck, card],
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

  leaveNode: () => {
    advanceAfterNode(set, get, get().currentNode);
  },

  nextChapter: () => {
    const ch = get().chapter + 1;
    if (ch > MAX_CHAPTER) return; // 已达层数上限，不再生成常规新层
    set({ map: generateMap(ch), chapter: ch, scene: 'map', currentNode: null, committedBattleNode: null, resultWin: false, hasSave: true });
    saveGameState(get()); // 开启新章（进入下一层）后自动存档
  },

  enterHidden: () => {
    // 进入隐藏秘境（第 4 层），仅一条通往最强 boss 的路径
    set({
      map: generateMap(HIDDEN_CHAPTER),
      chapter: HIDDEN_CHAPTER,
      scene: 'map',
      currentNode: null,
      committedBattleNode: null,
      resultWin: false,
      isFinalWin: false,
      hiddenAvailable: false,
      hasSave: true,
    });
    saveGameState(get()); // 进入隐藏秘境（新一层）后自动存档
  },

  restart: () => {
    clearSavedState(); // 重开即放弃当前进度
    set({ scene: 'title', map: null, combat: null, currentNode: null, committedBattleNode: null, resultWin: false, isFinalWin: false, hiddenAvailable: false, hasSave: false });
  },

  // 本场重开：重新进入当前战斗（保留进战前玩家状态，同敌人重新来过）
  restartBattle: () => {
    const { combat, player, chapter, preCombatHp } = get();
    if (!combat) return;
    const enemyDefId = combat.enemy.defId;
    // 用进战前血量（及护盾）恢复，避免上一场被扣的血量带入新战斗
    const restoredPlayer =
      preCombatHp != null ? { ...player, hp: preCombatHp, block: 0 } : player;
    const newCombat = startCombat(restoredPlayer, enemyDefId, chapter, combat.seed);
    set({ combat: newCombat, scene: 'battle' });
    playSfx('end.mp3'); // 重开本场音效
  },

  // 本局重开：放弃当前进度，清存档回到标题
  restartGame: () => {
    clearSavedState();
    set({ scene: 'title', map: null, combat: null, currentNode: null, committedBattleNode: null, chapter: 1, immortalTaken: [], killerTaken: [], relicsTaken: [], resultWin: false, isFinalWin: false, hiddenAvailable: false, hasSave: false });
    playSfx('end.mp3'); // 重开本局音效
  },

  openConfig: () => {
    // 记录进入配置前的场景（仅在尚未处于配置界面时记录），关闭配置后据此返回
    const cur = get().scene;
    if (cur !== 'config') set({ configReturn: cur });
    set({ scene: 'config' });
  },

  loadGame: () => {
    const data = loadSavedState();
    if (!data) return;
    // 仅「地图」「结算」为稳定可恢复状态；战斗/奖励等临时态未持久化，
    // 若存档停在非稳定场景，统一回退到地图决策点，避免读出一个不可继续的半截状态。
    const scene: Scene = data.scene === 'map' || data.scene === 'result' ? data.scene : 'map';
    set({
      scene,
      map: data.map,
      player: {
        ...data.player,
        immortalEssence: data.player.immortalEssence ?? 0,
        killerMoves: data.player.killerMoves ?? [],
        levelUpHistory: data.levelUpHistory ?? data.player.levelUpHistory ?? [],
      },
      currentNode: data.currentNode,
      committedBattleNode: data.committedBattleNode ?? null,
      rewardCards: data.rewardCards ?? [],
      rewardRelic: data.rewardRelic ?? null,
      yuanGain: data.yuanGain ?? 0,
      currentEvent: data.currentEvent ?? null,
      chapter: data.chapter,
      immortalTaken: data.immortalTaken,
      killerTaken: data.killerTaken ?? [],
      relicsTaken: data.relicsTaken,
      resultWin: data.resultWin,
      isFinalWin: data.isFinalWin,
      hiddenAvailable: data.hiddenAvailable,
      log: data.log ?? '',
      combat: null,
      hasSave: true,
    });
    playSfx('start.mp3'); // 主界面进入游戏音效（读档）
  },

  clearSave: () => {
    clearSavedState();
    set({ hasSave: false });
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
    clearSavedState(); // 陨落则本局结束，清除存档
    set({ scene: 'result', resultWin: false, hasSave: false, committedBattleNode: null });
    playSfx('end.mp3'); // 游戏失败音效
    return;
  }
  // 胜利：生成奖励
  const isBoss = currentNode?.type === 'boss';
  const isElite = currentNode?.type === 'elite';
  // 至宝 + 突破：战斗胜利回血
  const relicHeal = player.relics.reduce((s, r) => s + (r.healOnWin || 0), 0) + perkHealOnWin(player);
  // 战斗内永久生命上限变动（血河蛊 gainMaxHp / 血誓蛊 loseMaxHp 等即时生效，已写入 combat.player.maxHp）
  const battleMaxHpDelta = combat.player.maxHp - player.maxHp;
  // 击杀生命上限增益（血颅蛊等 onKillGainMaxHp，暂存于 pendingMaxHpGain，尚未并入 combat.player.maxHp）
  const killMaxHpGain = combat.pendingMaxHpGain || 0;
  const totalMaxHpGain = battleMaxHpDelta + killMaxHpGain;
  const finalMaxHp = player.maxHp + totalMaxHpGain;
  // 通关章节 BOSS → 回满血（视作章节奖励/休整，按最终上限计算）；普通/精英仅按至宝/突破回血
  const heal = isBoss ? finalMaxHp - player.hp : relicHeal;
  const healedPlayer = { ...player, maxHp: finalMaxHp, hp: Math.min(finalMaxHp, player.hp + heal + totalMaxHpGain) };
  set({ player: healedPlayer });
  // 突破经验：击败敌人获得经验，可能触发转数晋升（2 选 1 突破）
  const expGain = isBoss ? EXP_REWARD.boss : isElite ? EXP_REWARD.elite : EXP_REWARD.battle;
  const leveled = applyExp(set, get, expGain, 'reward', false);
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
  set({ rewardCards, rewardRelic, yuanGain, scene: leveled ? 'levelup' : 'reward', committedBattleNode: null });
  get().lockClicks(500); // 进入奖励/突破界面后 500ms 内屏蔽点击，防误触
}

function applyExp(
  set: (partial: Partial<GameStore>) => void,
  get: () => GameStore,
  amount: number,
  postScene: Scene,
  postAdvance: boolean,
): boolean {
  const player = get().player;
  let level = player.level;
  let exp = player.exp + amount;
  let leveled = false;
  while (level < MAX_LEVEL && exp >= expToNext(level)) {
    exp -= expToNext(level);
    level += 1;
    leveled = true;
  }
  if (level >= MAX_LEVEL) exp = 0;
  const updated: Player = { ...player, level, exp };
  set({ player: updated });
  if (leveled) {
    const choices = rollLevelUpOptions(updated, get().killerTaken, level);
    if (choices.length > 0) {
      set({
        levelUpChoices: choices,
        postLevelScene: postScene,
        postLevelAdvance: postAdvance,
      });
    } else {
      // 突破池已无可选项（历史已全部拿过），跳过突破界面，直接继续
      leveled = false;
    }
  }
  return leveled;
}

function pickRewardCards(n: number, immortalTaken: string[], allowImmortal: boolean): Card[] {
  const cards: Card[] = [];
  const used = new Set<string>();
  // 小概率给仙蛊（精英/BOSS）
  if (allowImmortal && Math.random() < 0.4) {
    const avail = getImmortalPool().filter((id) => !immortalTaken.includes(id));
    if (avail.length) {
      const id = avail[Math.floor(Math.random() * avail.length)];
      cards.push(instantiateCard(id));
      used.add(id);
    }
  }
  while (cards.length < n) {
    const id = getRewardPool()[Math.floor(Math.random() * getRewardPool().length)];
    if (used.has(id)) continue;
    used.add(id);
    cards.push(instantiateCard(id));
  }
  return cards;
}

function cardRankPrice(card: Card): number {
  const map: Record<string, number> = { rare: 40, epic: 70, legendary: 120 };
  return map[card.rarity] || 40;
}

// 卖蛊虫回收价（低于买入价）
function cardSellPrice(card: Card): number {
  const base: Record<string, number> = { rare: 20, epic: 35, legendary: 60 };
  return Math.max(5, (base[card.rarity] || 20) + (card.rank - 1) * 2);
}

// 节点处理完毕后：回到地图，或章节通关（boss 后），或死亡
function advanceAfterNode(
  set: (partial: Partial<GameStore>) => void,
  get: () => GameStore,
  node: MapNode | null
) {
  const { currentNode, player } = get();
  // 仙元：6 转前恒为 0；仅 6 转起每完成一个节点恢复 +1（不超过上限 = 基础上限 3 + 「仙元突破」加成），跨战斗携带
  const cap = immortalEssenceCap(player.level) + (player.essenceCap || 0);
  const recoveredEssence = player.level >= 6 ? Math.min((player.immortalEssence || 0) + 1, cap) : 0;
  if (player.hp <= 0) {
    set({ scene: 'result', resultWin: false, player: { ...player, immortalEssence: recoveredEssence } });
    playSfx('end.mp3'); // 游戏失败音效
    return;
  }
  if (currentNode?.type === 'boss') {
    const chapter = get().chapter;
    if (chapter >= HIDDEN_CHAPTER) {
      // 隐藏秘境通关 → 真·最终通关（超脱三界）
      clearSavedState();
      set({ scene: 'result', resultWin: true, isFinalWin: true, hiddenAvailable: false, hasSave: false, player: { ...player, immortalEssence: recoveredEssence } });
      return;
    }
    if (chapter >= MAX_CHAPTER) {
      // 第 7 章终极通关 → 最终通关，并随机开启隐藏秘境（混沌蛊母试炼）
      const hidden = Math.random() < HIDDEN_TRIGGER_RATE;
      clearSavedState();
      set({ scene: 'result', resultWin: true, isFinalWin: true, hiddenAvailable: hidden, hasSave: false, player: { ...player, immortalEssence: recoveredEssence } });
      return;
    }
    // 前六章：普通章节通关 → 可进入下一层
    clearSavedState();
    set({ scene: 'result', resultWin: true, isFinalWin: false, hiddenAvailable: false, hasSave: false, player: { ...player, immortalEssence: recoveredEssence } });
    return;
  }
  // 保留 currentNode（已访问），让地图基于其 next 连线推进；
  // 清除「已选未完成节点」标记并清除战斗/奖励临时态，回到地图继续向上爬
  set({ scene: 'map', combat: null, rewardCards: [], rewardRelic: null, hasSave: true, committedBattleNode: null, player: { ...player, immortalEssence: recoveredEssence } });
  saveGameState(get());
}

// 奇遇结算：发放突破经验并推进节点（收下/跳过奖励后统一调用）
function finalizeEvent(
  set: (partial: Partial<GameStore>) => void,
  get: () => GameStore
) {
  // 若玩家已在事件中陨落（hp<=0），直接结算失败，不再进入突破/推进，避免「死后还能选突破」
  if (get().player.hp <= 0) {
    set({ scene: 'result', resultWin: false });
    playSfx('end.mp3'); // 游戏失败音效
    return;
  }
  const eventLeveled = applyExp(set, get, EXP_REWARD.event, 'map', true);
  if (eventLeveled) {
    set({ scene: 'levelup' });
  } else {
    advanceAfterNode(set, get, get().currentNode);
  }
}

// 导出供 UI 使用价格等信息
export { cardRankPrice, cardSellPrice };
