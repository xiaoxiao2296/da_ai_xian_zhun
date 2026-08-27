import type { Card } from './types';

// 战斗随机与数值工具。保持无状态，便于测试和其他战斗模块复用。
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
export function randInt(max: number, rng?: () => number): number {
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

// 仙元上限：蛊仙级专属资源，固定基础上限 3；不再随转数提升，仅「仙元突破」突破可额外 +value
export function immortalEssenceCap(_level: number): number {
  return 3;
}

// ===== 平衡：难度随章节缩放 =====
export function chapterScale(chapter: number): number {
  return 1 + Math.max(0, chapter - 1) * 0.18;
}

export function chapterHpScale(chapter: number): number {
  return 1 + Math.max(0, chapter - 1) * 0.12;
}

// 转数压制：主角转数每低于蛊虫转数 3 转，催动该蛊虫额外消耗 +1 真元。
export function rankSurcharge(rank: number, level: number): number {
  const lv = level ?? 0;
  if (rank <= lv) return 0;
  return Math.floor((rank - lv) / 3);
}

// 对单张蛊虫叠加「转数压制」附加真元。
export function applyRankSurcharge(card: Card, level: number): Card {
  const surcharge = rankSurcharge(card.rank, level);
  if (surcharge <= 0) return card;
  const result: Card = { ...card, cost: card.cost + surcharge };
  if (card.baseCost != null) result.baseCost = card.baseCost + surcharge;
  return result;
}
