import { startCombat, playCard, endTurn, drawCards, instantiateCard } from './combat';
import type { Player } from './types';

function makePlayer(): Player {
  return {
    runSeed: 1,
    maxHp: 70,
    hp: 70,
    energy: 3,
    block: 0,
    baseEnergy: 3,
    yuanStone: 0,
    deck: [
      instantiateCard('bai_shi'),
      instantiateCard('bai_shi'),
      instantiateCard('rong_lu'),
      instantiateCard('suan_ji'),
      instantiateCard('du_gu'),
    ],
    relics: [],
    attackBuff: 0,
  };
}

let pass = 0;
let fail = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { pass++; console.log('  ✅', msg); }
  else { fail++; console.log('  ❌', msg); }
}

// Test 1: 初始抽 5 张，真元充足
{
  const p = makePlayer();
  const s = startCombat(p, 'gu_chong');
  assert(s.hand.length === 5, `初始手牌为5张 (实际 ${s.hand.length})`);
  assert(s.player.energy === 3, `初始真元为3 (实际 ${s.player.energy})`);
  assert(!s.over, '战斗未结束');
}

// Test 2: 出牌扣真元与造成伤害
{
  const p = makePlayer();
  const s = startCombat(p, 'gu_chong');
  const before = s.enemy.hp;
  const idx = s.hand.findIndex((c) => c.effects.some((e) => e.type === 'attack'));
  if (idx >= 0) {
    const cost = s.hand[idx].cost;
    const ok = playCard(s, idx);
    assert(ok, '攻击牌可打出');
    assert(s.player.energy === 3 - cost, `出牌后真元减少 (剩余 ${s.player.energy})`);
    assert(s.enemy.hp < before, `敌人生命下降 (${before} -> ${s.enemy.hp})`);
  } else {
    assert(false, '手牌中应存在攻击牌');
  }
}

// Test 3: 真元不足无法出牌
{
  const p = makePlayer();
  const s = startCombat(p, 'gu_chong');
  s.player.energy = 0;
  const ok = playCard(s, 0);
  assert(!ok, '真元不足时无法出牌');
}

// Test 4: 结束回合 → 敌人行动 → 玩家受击或护盾抵消
{
  const p = makePlayer();
  const s = startCombat(p, 'gu_chong');
  const hpBefore = s.player.hp;
  s.player.block = 100; // 无限护盾
  endTurn(s);
  assert(s.turn === 1, `回合推进到1 (实际 ${s.turn})`);
  assert(s.player.hp === hpBefore, '满护盾时不受伤');
  assert(s.hand.length === 5, '新回合重新抽5张');
}

// Test 5: 敌人死亡判定
{
  const p = makePlayer();
  const s = startCombat(p, 'gu_chong');
  s.enemy.hp = 1;
  const idx = s.hand.findIndex((c) => c.effects.some((e) => e.type === 'attack'));
  if (idx >= 0) { playCard(s, idx); }
  assert(s.over && s.result === 'win', '敌人生命归零判定胜利');
}

// Test 6: 玩家死亡判定
{
  const p = makePlayer();
  const s = startCombat(p, 'gu_chong');
  s.player.hp = 1;
  s.player.block = 0;
  // 强制敌人攻击
  s.enemy.intents = [{ type: 'attack', value: 50, desc: '测试' }];
  s.enemy.intentIndex = 0;
  endTurn(s);
  assert(s.over && s.result === 'lose', '玩家生命归零判定失败');
}

// Test 7: 杀招联动附加奖励（defend/guard/draw 外挂 comboType 必须生效）
// 这些非攻击类联动此前被引擎忽略（仅 attack 分支处理），是静默 bug。
{
  // 7a: defend 联动 —— 硬气蛊/铜皮蛊/战意蛊的「联动额外真气」
  {
    const p = makePlayer();
    const s = startCombat(p, 'gu_chong');
    s.player.energy = 99;
    s.discardPile.push(...s.hand);
    s.hand = [];
    const c = instantiateCard('jin_gang');
    c.effects = [{ type: 'defend', value: 5, target: 'self', comboType: 'defend', comboValue: 5 }];
    s.hand.push(c);
    s.comboSchool = c.school; // 上一张同流派 → 触发联动
    const blockBefore = s.player.block;
    playCard(s, 0);
    assert(s.player.block - blockBefore === 10, `defend 联动：基础5+联动5=10 真气 (实际 ${s.player.block - blockBefore})`);
  }
  // 7b: guard 联动 —— 金罡蛊的「联动额外护体」
  {
    const p = makePlayer();
    const s = startCombat(p, 'gu_chong');
    s.player.energy = 99;
    s.discardPile.push(...s.hand);
    s.hand = [];
    const c = instantiateCard('jin_gang');
    c.effects = [{ type: 'defend', value: 5, target: 'self', comboType: 'guard', comboValue: 1 }];
    s.hand.push(c);
    s.comboSchool = c.school;
    const guardBefore = s.player.guard;
    playCard(s, 0);
    assert(s.player.guard - guardBefore === 1, `guard 联动：护体 +1 (实际 ${s.player.guard - guardBefore})`);
  }
  // 7c: draw 联动 —— 惯力蛊的「联动抽牌」
  {
    const p = makePlayer();
    const s = startCombat(p, 'gu_chong');
    s.player.energy = 99;
    s.discardPile.push(...s.hand);
    s.hand = [];
    const c = instantiateCard('guan_li');
    c.effects = [{ type: 'attack', value: 5, target: 'enemy', comboType: 'draw', comboValue: 2 }];
    s.hand.push(c);
    s.comboSchool = c.school;
    const handLen = s.hand.length; // 1（仅该卡）
    playCard(s, 0);
    // 打出移除 1 张，联动抽 2 张 → 手牌净 +2（相对打出前 -1）
    assert(s.hand.length - (handLen - 1) === 2, `draw 联动：额外抽 2 张 (实际 ${s.hand.length - (handLen - 1)})`);
  }
  // 7d: 反向验证 —— 上一张非同流派时联动不触发
  {
    const p = makePlayer();
    const s = startCombat(p, 'gu_chong');
    s.player.energy = 99;
    s.discardPile.push(...s.hand);
    s.hand = [];
    const c = instantiateCard('jin_gang');
    c.effects = [{ type: 'defend', value: 5, target: 'self', comboType: 'guard', comboValue: 1 }];
    s.hand.push(c);
    s.comboSchool = '智道'; // 上一张不同流派 → 不触发联动
    const guardBefore = s.player.guard;
    playCard(s, 0);
    assert(s.player.guard - guardBefore === 0, `非同流派：护体联动不触发 (实际 ${s.player.guard - guardBefore})`);
  }
}

console.log(`\n战斗测试：${pass} 通过, ${fail} 失败`);
if (fail > 0) process.exit(1);
