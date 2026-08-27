import type { Card, CardDef } from './types';
import { CARD_DEFS } from '../data/cards';
import { uid } from './combatUtils';

// 卡牌定义到运行时实例的转换，以及强化覆盖逻辑。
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
  if (upgraded && def.upgrade) return applyUpgrade(base, def.upgrade);
  return base;
}

export function applyUpgrade(card: Card, up: Partial<Card>): Card {
  return { ...card, ...up, upgraded: true };
}
