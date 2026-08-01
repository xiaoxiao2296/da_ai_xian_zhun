import { rollLevelUpOptions } from './perks';
import { instantiateCard } from '../game/combat';
import type { Player } from '../game/types';

let pass = 0;
let fail = 0;

function assert(cond: boolean, msg: string) {
  if (cond) {
    pass++;
    console.log('  ✅', msg);
  } else {
    fail++;
    console.log('  ❌', msg);
  }
}

function makePlayer(level: number): Player {
  return {
    runSeed: 1,
    maxHp: 75,
    hp: 75,
    energy: 3,
    block: 0,
    baseEnergy: 3,
    yuanStone: 0,
    deck: [instantiateCard('bai_shi'), instantiateCard('fan_tie'), instantiateCard('bai_shi')],
    relics: [],
    attackBuff: 0,
    level,
    exp: 0,
    perks: [],
    killerMoves: [],
    immortalEssence: 0,
  };
}

{
  const lowLevel = makePlayer(5);
  const options = rollLevelUpOptions(lowLevel, []);
  assert(options.length === 2, '5转升级给出 2 选 1 突破选项');
  assert(options.every((o) => o.kind === 'perk'), '5转时不出现主动仙道杀招');
}

{
  const highLevel = makePlayer(6);
  const options = rollLevelUpOptions(highLevel, []);
  assert(options.some((o) => o.kind === 'killer'), '6转时允许出现主动仙道杀招');
}

console.log(`\n突破测试：${pass} 通过, ${fail} 失败`);
if (fail > 0) process.exit(1);
