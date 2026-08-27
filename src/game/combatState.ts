import type { Card, Enemy, Player } from './types';

// 一场战斗的完整可变状态。战斗 API 保持原地修改语义，由 store 负责触发 UI 更新。
export interface CombatState {
  player: Player;
  enemy: Enemy;
  drawPile: Card[];
  hand: Card[];
  discardPile: Card[];
  exhaustPile: Card[];
  turn: number;
  comboSchool: string | null;
  playedThisTurn: Card[];
  schoolDiscountCharge: Record<string, number>;
  playCount: Record<string, number>;
  over: boolean;
  result: 'win' | 'lose' | null;
  log: string[];
  noDraw: boolean;
  lastDud: boolean;
  seed: number;
  _rng?: () => number;
  kmCharges: Record<string, number>;
  skipEnemyNext?: boolean;
  enemyIntentMult?: number;
  pendingMaxHpGain: number;
}
