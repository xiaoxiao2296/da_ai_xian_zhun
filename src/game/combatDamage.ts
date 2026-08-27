import type { Enemy } from './types';
import type { CombatState } from './combatState';

// 伤害、护盾和战斗结束判定。回合编排与卡牌效果通过这些基础操作交互。
export function gainBlock(state: CombatState, amount: number): void {
  if (amount <= 0) {
    state.player.block += amount;
    return;
  }
  const extra = state.player.guard || 0;
  state.player.block += amount + extra;
  if (extra) state.log.push(`护体生效：额外真气 +${extra}`);
}

export function dealToEnemy(state: CombatState, dmg: number): { dealt: number; absorbed: number } {
  const en = state.enemy;
  let final = dmg;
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

export function dealTrue(state: CombatState, dmg: number): void {
  if (dmg <= 0) return;
  const en = state.enemy;
  const final = en.debuffs?.vulnerable ? Math.round(dmg * 1.5) : dmg;
  en.hp -= final;
  if (en.hp < 0) en.hp = 0;
  state.log.push(`无视真气造成 ${final} 点伤`);
}

export function previewEnemyDamage(enemy: Enemy, raw: number, intentMult = 1): number {
  let dmg = raw;
  if (enemy.debuffs?.weak) dmg = Math.floor(dmg * 0.75);
  if (enemy.atkDown) dmg = Math.max(0, dmg - enemy.atkDown);
  if (intentMult && intentMult !== 1) dmg = Math.floor(dmg * intentMult);
  return Math.max(1, dmg);
}

export function dealToPlayer(state: CombatState, dmg: number): { dealt: number; absorbed: number } {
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

export function checkDeath(state: CombatState): void {
  if (state.enemy.hp <= 0) {
    state.over = true;
    state.result = 'win';
    state.log.push(`${state.enemy.name} 被击败！`);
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
