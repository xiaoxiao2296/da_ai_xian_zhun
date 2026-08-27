import type { Card } from './types';
import { instantiateCard } from './combatCards';
import { getImmortalPool, getRewardPool } from '../data/cards';

// 奖励生成与商店经济规则。只依赖数据和参数，不依赖 Zustand。
export function pickRewardCards(n: number, immortalTaken: string[], allowImmortal: boolean): Card[] {
  const cards: Card[] = [];
  const used = new Set<string>();

  if (allowImmortal && Math.random() < 0.4) {
    const available = getImmortalPool().filter((id) => !immortalTaken.includes(id));
    if (available.length) {
      const id = available[Math.floor(Math.random() * available.length)];
      cards.push(instantiateCard(id));
      used.add(id);
    }
  }

  while (cards.length < n) {
    const pool = getRewardPool();
    if (pool.length === 0) return cards;
    const id = pool[Math.floor(Math.random() * pool.length)];
    if (used.has(id)) {
      // 配置池少于 n 个唯一卡牌时，避免原实现无限循环。
      if (used.size >= pool.length) return cards;
      continue;
    }
    used.add(id);
    cards.push(instantiateCard(id));
  }
  return cards;
}

export function cardRankPrice(card: Card): number {
  const map: Record<string, number> = { rare: 40, epic: 70, legendary: 120 };
  return map[card.rarity] || 40;
}

export function cardSellPrice(card: Card): number {
  const base: Record<string, number> = { rare: 20, epic: 35, legendary: 60 };
  return Math.max(5, (base[card.rarity] || 20) + (card.rank - 1) * 2);
}
