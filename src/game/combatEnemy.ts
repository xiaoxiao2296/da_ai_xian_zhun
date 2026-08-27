import type { Enemy, EnemyDef } from './types';
import { ENEMY_DEFS } from '../data/enemies';
import { chapterHpScale, chapterScale, randInt, uid } from './combatUtils';

// 敌人实例化与当前意图读取。敌人回合执行仍由 combat.ts 编排。
export function makeEnemy(defId: string, chapter = 1, rng?: () => number): Enemy {
  const def = ENEMY_DEFS[defId] as EnemyDef;
  const [lo, hi] = def.maxHp;

  // Boss 的数值已在 enemies.ts 中按章节硬编码递增，不再叠加 chapterScale。
  if (def.isBoss) {
    const baseHp = lo + randInt(hi - lo + 1, rng);
    const bossHp = Math.round(baseHp * 0.95);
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

  const baseHp = lo + randInt(hi - lo + 1, rng);
  const maxHp = Math.round(baseHp * chapterHpScale(chapter) * 0.95);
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
    return {
      ...raw,
      type: 'charge' as const,
      value: enemy.charged.damage,
      desc: `释放蓄力：造成 ${enemy.charged.damage} 点伤`,
    };
  }
  return raw;
}
