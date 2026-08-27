import type { Player } from './types';
import { CARD_DEFS } from '../data/cards';
import { RELIC_DEFS } from '../data/relics';
import { SETTINGS } from '../data/settings';
import { instantiateCard } from './combatCards';

// 根据当前运行时配置创建一局新游戏的玩家状态。
export function makeInitialPlayer(): Player {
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
