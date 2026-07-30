import { startCombat, playCard, endTurn, drawCards, instantiateCard, useKillerMove } from './combat';
import { KILLER_MOVE_DEFS } from '../data/killerMoves';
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
      instantiateCard('xue_qi'),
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

// Test 1: 初始抽 4 张，真元充足
{
  const p = makePlayer();
  const s = startCombat(p, 'gu_chong');
  assert(s.hand.length === 4, `初始手牌为4张 (实际 ${s.hand.length})`);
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
  assert(s.hand.length === 4, '新回合重新抽4张');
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

// Test 8: 仙道杀招 —— 描述与实现一致性回归
{
  // 构造只持有指定杀招的玩家，并起一场战斗
  function makeKMPlayer(ids: string[]): Player {
    return { ...makePlayer(), level: 1, killerMoves: ids, immortalEssence: 0 };
  }
  function setup(id: string, intent?: any) {
    const p = makeKMPlayer([id]);
    const s = startCombat(p, 'gu_chong');
    s.player.immortalEssence = 99; // 免仙元不足干扰扣减
    s.enemy.hp = 1000;             // 防止误杀触发战斗结束
    if (intent) { s.enemy.intents = [intent]; s.enemy.intentIndex = 0; s.enemy.charged = undefined; }
    return s;
  }

  // 万我：本回合未出力道 → 力道虚影冲锋（伤害 8，获等量护盾）
  {
    const s = setup('wan_wo');
    const essBefore = s.player.immortalEssence;
    const chBefore = s.kmCharges['wan_wo'];
    const hpBefore = s.enemy.hp;
    const ok = useKillerMove(s, 'wan_wo');
    const dealt = hpBefore - s.enemy.hp;
    assert(ok, '万我可施展');
    assert(s.kmCharges['wan_wo'] === chBefore - 1, '万我消耗 1 充能');
    assert(s.player.immortalEssence === essBefore - KILLER_MOVE_DEFS['wan_wo'].cost, '万我扣除对应仙元');
    assert(dealt === 8, `万我虚影伤害=8 (实际 ${dealt})`);
    assert(s.player.block === dealt, `万我获等量护盾 (盾${s.player.block}/伤${dealt})`);
  }

  // 逆流河：封印 + 1.0×意图伤(无视真气) + 易伤1
  {
    const s = setup('ni_liu_he', { type: 'attack', value: 10, desc: 'x' });
    s.enemy.block = 50; // 即便有真气也该被无视
    const hpBefore = s.enemy.hp;
    useKillerMove(s, 'ni_liu_he');
    assert(hpBefore - s.enemy.hp === 10, `逆流河逆反 1.0×意图伤=10(无视真气) (实际 ${hpBefore - s.enemy.hp})`);
    assert(s.skipEnemyNext === true, '逆流河封印敌人下次行动');
    assert((s.enemy.debuffs?.vulnerable ?? 0) === 1, '逆流河令敌人易伤1');
  }

  // 逆流河：敌人意图为下毒（非攻击）→ 仍应封印其下次行动（此前因无伤害提前 break 而失效）
  {
    const s = setup('ni_liu_he', { type: 'poison', value: 5, desc: 'x' });
    if (s.enemy.debuffs == null) s.enemy.debuffs = {};
    useKillerMove(s, 'ni_liu_he');
    assert(s.skipEnemyNext === true, '逆流河对下毒等非攻击意图仍能封印');
  }

  // 招灾：非攻击意图 → 固定12灾劫 + 自身+1真气
  {
    const s = setup('zhao_zai', { type: 'defend', value: 6, desc: 'y' });
    const hpBefore = s.enemy.hp;
    const blkBefore = s.player.block;
    useKillerMove(s, 'zhao_zai');
    assert(hpBefore - s.enemy.hp === 12, `招灾非攻击→固定12灾劫 (实际 ${hpBefore - s.enemy.hp})`);
    assert(s.player.block - blkBefore === 1, '招灾自身获得1真气');
  }

  // 落英缤纷：3段×4 + 削攻3 + 流血3
  {
    const s = setup('luo_ying');
    const hpBefore = s.enemy.hp;
    useKillerMove(s, 'luo_ying');
    const dealt = hpBefore - s.enemy.hp;
    assert(dealt === 12, `落英3段×4=12 (实际 ${dealt})`);
    assert((s.enemy.atkDown ?? 0) === 3, '落英削敌人攻击增益3');
    assert((s.enemy.debuffs?.bleed ?? 0) === 3, '落英施加流血3');
  }

  // 雷神子：召雷14 + 自爆8 + 立即6护盾
  {
    const s = setup('lei_shen_zi');
    const hpBefore = s.enemy.hp;
    useKillerMove(s, 'lei_shen_zi');
    const dealt = hpBefore - s.enemy.hp;
    assert(dealt === 22, `雷神子召雷14+自爆8=22 (实际 ${dealt})`);
    assert(s.player.block === 6, `雷神子获得6真气护盾 (实际 ${s.player.block})`);
  }

  // 无双偃月斩：20伤(50%穿透无视真气) + 破甲清盾 + 易伤2
  {
    const s = setup('wu_shuang');
    s.enemy.block = 30; // 破甲应先清空真气；其中 10 点普攻伤被原真气吸收
    const hpBefore = s.enemy.hp;
    useKillerMove(s, 'wu_shuang');
    const dealt = hpBefore - s.enemy.hp;
    assert(dealt === 10, `无双穿透10无视真气、另10被真气吸收 (实际 ${dealt})`);
    assert(s.enemy.block === 0, '无双破甲清空敌人真气');
    assert((s.enemy.debuffs?.vulnerable ?? 0) === 2, '无双令敌人易伤2');
  }

  // 见面曾相识：削1真气 + 下次行动伤害-50%
  {
    const s = setup('jian_mian');
    s.enemy.block = 5;
    useKillerMove(s, 'jian_mian');
    assert(s.enemy.block === 4, `见面曾相识削1真气 (实际 ${s.enemy.block})`);
    assert(Math.abs((s.enemyIntentMult ?? 1) - 0.5) < 1e-9, '见面曾相识下次行动-50%');
  }

  // 星澜巨柱：16伤 + 眩晕跳下次
  {
    const s = setup('xing_lan');
    const hpBefore = s.enemy.hp;
    useKillerMove(s, 'xing_lan');
    const dealt = hpBefore - s.enemy.hp;
    assert(dealt === 16, `星澜16伤 (实际 ${dealt})`);
    assert(s.skipEnemyNext === true, '星澜眩晕跳过敌人下次行动');
  }

  // 反向：未持有该杀招则无法施展
  {
    const s = startCombat(makeKMPlayer([]), 'gu_chong');
    assert(useKillerMove(s, 'wan_wo') === false, '未持有杀招时无法施展');
  }
}

// Test 9: 转数压制 —— 主角转数每低于蛊虫转数 3 转，催动额外 +1 真元
{
  const mk = (rank: number): Player => {
    const p = makePlayer();
    p.deck = [ (() => { const c = instantiateCard('bai_shi'); c.rank = rank; return c; })() ];
    return p;
  };
  const findRank = (s: any, rank: number) =>
    s.hand.concat(s.drawPile, s.discardPile).find((c: any) => c.rank === rank);

  // 主角0转：3转+1、6转+2、9转+3；2转无附加
  {
    const p = makePlayer();
    p.level = 0;
    p.deck = [3, 6, 9, 2].map((r) => { const c = instantiateCard('bai_shi'); c.rank = r; return c; });
    const s = startCombat(p, 'gu_chong');
    assert(findRank(s, 3).cost === 1 + 1, `0转催动3转蛊虫：基础1+转压1=2 (实际 ${findRank(s, 3).cost})`);
    assert(findRank(s, 6).cost === 1 + 2, `0转催动6转蛊虫：基础1+转压2=3 (实际 ${findRank(s, 6).cost})`);
    assert(findRank(s, 9).cost === 1 + 3, `0转催动9转蛊虫：基础1+转压3=4 (实际 ${findRank(s, 9).cost})`);
    assert(findRank(s, 2).cost === 1, `0转催动2转蛊虫：差距不足3，无转压 (实际 ${findRank(s, 2).cost})`);
  }
  // 转数提升后转压递减：3转主角催动3转无附加、催动6转差距3→+1
  {
    const p = makePlayer();
    p.level = 3;
    p.deck = [3, 6].map((r) => { const c = instantiateCard('bai_shi'); c.rank = r; return c; });
    const s = startCombat(p, 'gu_chong');
    assert(findRank(s, 3).cost === 1, `3转催动3转蛊虫：无转压 (实际 ${findRank(s, 3).cost})`);
    assert(findRank(s, 6).cost === 1 + 1, `3转催动6转蛊虫：差距3→转压1 (实际 ${findRank(s, 6).cost})`);
  }
  // 主角转数≥蛊虫转数：始终无附加费
  {
    const p = makePlayer();
    p.level = 9;
    p.deck = [ (() => { const c = instantiateCard('bai_shi'); c.rank = 3; return c; })() ];
    const s = startCombat(p, 'gu_chong');
    assert(findRank(s, 3).cost === 1, `9转催动3转蛊虫：无转压 (实际 ${findRank(s, 3).cost})`);
  }
}

// Test 10: 血颅蛊击杀敌人应累计最大生命增益（onKillGainMaxHp 需经 instantiateCard 落到运行时 Card）
{
  const p = makePlayer();
  p.level = 0;
  p.deck = [ instantiateCard('xue_lu') ];
  const s = startCombat(p, 'gu_chong');
  const xl = s.hand.concat(s.drawPile, s.discardPile).find((c) => c.defId === 'xue_lu')!;
  assert(!!xl && xl.onKillGainMaxHp === 3, `运行时卡牌应携带 onKillGainMaxHp=3 (实际 ${xl?.onKillGainMaxHp})`);
  s.enemy.hp = 1;
  s.hand = [ xl, ...s.hand.filter((c) => c !== xl) ];
  s.drawPile = s.drawPile.filter((c) => c !== xl);
  s.discardPile = s.discardPile.filter((c) => c !== xl);
  s.player.energy = 9;
  const ok = playCard(s, 0);
  assert(ok, '血颅蛊应能成功催动');
  assert(s.over, '血颅蛊击杀敌人后战斗应结束');
  assert(s.pendingMaxHpGain === 3, `击杀应累计最大生命 +3 (实际 ${s.pendingMaxHpGain})`);
  // 强化版应为 +5
  const p2 = makePlayer();
  p2.deck = [ instantiateCard('xue_lu', true) ];
  const s2 = startCombat(p2, 'gu_chong');
  const xl2 = s2.hand.concat(s2.drawPile, s2.discardPile).find((c) => c.defId === 'xue_lu')!;
  assert(xl2.onKillGainMaxHp === 5, `强化血颅蛊应携带 onKillGainMaxHp=5 (实际 ${xl2.onKillGainMaxHp})`);
}

console.log(`\n战斗测试：${pass} 通过, ${fail} 失败`);
if (fail > 0) process.exit(1);
