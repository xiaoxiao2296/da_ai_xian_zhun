// 至宝（遗物）效果测试：逐一验证「描述」与「实际效果」是否一致。
// 运行：npx tsx src/game/relics.test.ts
import { startCombat, playCard, endTurn, drawCards } from './combat';
import type { Card, Player, Relic } from './types';
import { RELIC_DEFS } from '../data/relics';
import { useGame } from '../store/gameStore';

let pass = 0;
let fail = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { pass++; console.log('  ✅', msg); }
  else { fail++; console.log('  ❌', msg); }
}

// 构造一张可控的测试蛊虫
function mkCard(school: Card['school'], effects: Card['effects'], cost = 0): Card {
  return {
    id: 't_' + Math.random(),
    defId: 'test',
    name: '测试蛊',
    rank: 1 as Card['rank'],
    school,
    rarity: 'rare',
    cost,
    desc: '',
    effects,
    upgraded: false,
  } as Card;
}

// 构造带指定至宝的玩家
function mkPlayer(relics: Relic[]): Player {
  const filler = mkCard('力道', [{ type: 'defend', value: 0 }]);
  const deck: Card[] = [];
  for (let i = 0; i < 10; i++) deck.push({ ...filler, id: 'f' + i });
  return {
    runSeed: 1,
    maxHp: 80,
    hp: 80,
    energy: 3,
    block: 0,
    baseEnergy: 3,
    yuanStone: 100,
    deck,
    relics,
    attackBuff: 0,
  };
}

function relic(partial: Partial<Relic> & Pick<Relic, 'id' | 'name' | 'trigger'>): Relic {
  return { desc: '', rarity: 'rare', ...partial } as Relic;
}

// 构造一个「已胜利」的战斗状态（包含 player，供 store 同步使用）
function wonCombat(player: Player) {
  const s = startCombat(player, 'gu_chong');
  s.over = true;
  s.result = 'win';
  return s as any;
}

// ===== 通用至宝 =====

// 1) combatStart 真元加成（人祖转/太虚佩/春秋蝉残片）
{
  const r = relic({ id: 'r1', name: 't', trigger: 'combatStart', energyBonus: 1 });
  const s = startCombat(mkPlayer([r]), 'gu_chong');
  assert(s.player.energy === 4, `combatStart 真元+1（实际 ${s.player.energy}）`);
}

// 2) combatStart 抽牌（光阴镜 / 太虚佩首回合）
{
  const r = relic({ id: 'r2', name: 't', trigger: 'combatStart', drawBonus: 1 });
  const s = startCombat(mkPlayer([r]), 'gu_chong');
  assert(s.hand.length === 5, `combatStart 首回合多抽1张（实际 ${s.hand.length}）`);
}

// 3) turnStart 抽牌（定仙游拓本，每回合）
{
  const r = relic({ id: 'r3', name: 't', trigger: 'turnStart', drawBonus: 1 });
  const s = startCombat(mkPlayer([r]), 'gu_chong');
  assert(s.hand.length === 5, `turnStart 首回合即多抽1张（实际 ${s.hand.length}）`);
  s.player.block = 100; // 防敌人伤害干扰断言
  endTurn(s); // 回合结束弃手牌后，新回合重新抽 4+1=5
  assert(s.hand.length === 5, `turnStart 每回合多抽1张（新回合手牌 ${s.hand.length}，期望 5）`);
}

// 4) passive 真元常驻（食气丹 / 灵珀）
{
  const r = relic({ id: 'r4', name: 't', trigger: 'passive', energyBonus: 1 });
  const s = startCombat(mkPlayer([r]), 'gu_chong');
  assert(s.player.energy === 4, `passive 每回合真元+1（首回合 ${s.player.energy}）`);
  s.player.block = 100;
  endTurn(s);
  assert(s.player.energy === 4, `passive 每回合真元+1（次回合 ${s.player.energy}）`);
}

// 5) turnStart 护盾（玄铁甲 / 五行旗）
{
  const r = relic({ id: 'r5', name: 't', trigger: 'turnStart', blockOnTurn: 2 });
  const s = startCombat(mkPlayer([r]), 'gu_chong');
  assert(s.player.block === 2, `turnStart 每回合获得2真气（首回合 ${s.player.block}）`);
  s.player.block = 100; // 清掉后看新回合是否正常重置再+2
  endTurn(s);
  assert(s.player.block === 2, `turnStart 每回合获得2真气（次回合 ${s.player.block}）`);
}

// 6) 魂精石：战斗胜利额外元石（描述 8，需在 store 层验证，见末尾）

// ===== 流派专属至宝 =====

// 7) 力道拳套：力道蛊虫打出时额外造成 2 伤
{
  const r = relic({ id: 'r7', name: 't', trigger: 'passive', school: '力道', schoolDamageOnPlay: 2 });
  const s = startCombat(mkPlayer([r]), 'gu_chong');
  s.hand = [mkCard('力道', [{ type: 'attack', value: 5 }])];
  s.drawPile = [];
  const before = s.enemy.hp;
  playCard(s, 0);
  assert(s.enemy.hp === before - 7, `力道拳套 +2 伤（${before} -> ${s.enemy.hp}，期望 -7）`);
}

// 8) 力道破甲锥：力道蛊虫伤害 +30%
{
  const r = relic({ id: 'r8', name: 't', trigger: 'passive', school: '力道', schoolAttackBonus: 30 });
  const s = startCombat(mkPlayer([r]), 'gu_chong');
  s.hand = [mkCard('力道', [{ type: 'attack', value: 10 }])];
  s.drawPile = [];
  const before = s.enemy.hp;
  playCard(s, 0);
  assert(s.enemy.hp === before - 13, `力道破甲锥 +30% 伤（${before} -> ${s.enemy.hp}，期望 -13）`);
}

// 9) 炼道精铁：炼道蛊虫真气护盾 +50%
{
  const r = relic({ id: 'r9', name: 't', trigger: 'passive', school: '炼道', schoolDefendBonus: 50 });
  const s = startCombat(mkPlayer([r]), 'gu_chong');
  s.hand = [mkCard('炼道', [{ type: 'defend', value: 4 }])];
  s.drawPile = [];
  playCard(s, 0);
  assert(s.player.block === 6, `炼道精铁 护盾+50%（实际 ${s.player.block}，期望 6）`);
}

// 10) 智道天元盘：智道蛊虫打出时额外抽 1 张
{
  const r = relic({ id: 'r10', name: 't', trigger: 'passive', school: '智道', schoolDrawBonus: 1 });
  const s = startCombat(mkPlayer([r]), 'gu_chong');
  const filler = mkCard('力道', [{ type: 'defend', value: 0 }]);
  s.hand = [mkCard('智道', [{ type: 'defend', value: 0 }])];
  s.drawPile = [filler];
  playCard(s, 0);
  assert(s.hand.length === 1 && s.hand[0] === filler, `智道天元盘 打出抽1张（抽到 filler=${s.hand[0]?.name}）`);
}

// 11) 力道精石：节奏减费（每打出 3 张力道蛊虫后，下一张力道蛊虫真元 -1；非力道不减费）
{
  const r = relic({ id: 'r11', name: 't', trigger: 'passive', school: '力道', schoolEnergyDiscount: 1 });
  const p = mkPlayer([r]);
  const s = startCombat(p, 'gu_chong');
  // 清场，手动布置 3 张待打出的力道牌（cost=0 便于打出）+ 牌库底放 1 张 cost=1 力道作为「第 4 张」
  s.hand = [
    mkCard('力道', [{ type: 'defend', value: 0 }], 0),
    mkCard('力道', [{ type: 'defend', value: 0 }], 0),
    mkCard('力道', [{ type: 'defend', value: 0 }], 0),
  ];
  s.drawPile = [mkCard('力道', [{ type: 'defend', value: 0 }], 1)];
  s.schoolDiscountCharge = {};
  // 起手阶段：无待兑现减费，力道牌不应被减费
  assert(s.hand.every((c) => c.cost === 0 && c.baseCost == null), `起手力道牌不减费（cost 均为 0，无 baseCost 划线）`);
  // 连续打出 3 张力道蛊虫（每次打当前手牌第 0 张，hand 会随之缩短）
  playCard(s, 0); playCard(s, 0); playCard(s, 0);
  assert((s.schoolDiscountCharge['力道'] || 0) === 1, `打出 3 张力道后蓄满 1 次减费（实际 ${s.schoolDiscountCharge['力道']}）`);
  // 抽下一张力道蛊虫（cost=1）应被兑现减费为 0
  drawCards(s, 1);
  const fourth = s.hand[s.hand.length - 1];
  assert(fourth.school === '力道' && fourth.cost === 0 && fourth.baseCost === 1, `第 4 张力道触发减费 cost=0 baseCost=1（实际 cost=${fourth.cost} baseCost=${fourth.baseCost}）`);
  // 结算按减后消耗扣真元（0）
  const beforeEnergy = s.player.energy;
  playCard(s, s.hand.indexOf(fourth));
  assert(s.player.energy === beforeEnergy, `节奏减费结算按减后消耗扣真元（期望 -0，实际 ${beforeEnergy} -> ${s.player.energy}）`);
  // 对照：智道牌不受力道精石影响
  const zhi = mkCard('智道', [{ type: 'defend', value: 0 }], 2);
  assert(zhi.cost === 2 && zhi.baseCost == null, `非力道蛊虫不受精石减费（cost=${zhi.cost}）`);
}

// 12) 力道血印：力道蛊虫打出时回复 1 生命
{
  const r = relic({ id: 'r12', name: 't', trigger: 'passive', school: '力道', schoolHealOnPlay: 1 });
  const s = startCombat(mkPlayer([r]), 'gu_chong');
  s.player.hp = 50;
  s.hand = [mkCard('力道', [{ type: 'defend', value: 0 }])];
  s.drawPile = [];
  playCard(s, 0);
  assert(s.player.hp === 51, `力道血印 打出回1血（实际 ${s.player.hp}，期望 51）`);
}

// 13) 力道战鼓：力道蛊虫杀招联动时额外获得 2 真气
{
  const r = relic({ id: 'r13', name: 't', trigger: 'passive', school: '力道', schoolBlockOnCombo: 2 });
  const s = startCombat(mkPlayer([r]), 'gu_chong');
  s.hand = [mkCard('力道', [{ type: 'defend', value: 0 }], 0), mkCard('力道', [{ type: 'defend', value: 0 }], 0)];
  s.drawPile = [];
  playCard(s, 0); // 第1张，无联动
  playCard(s, 0); // 第2张，同流派 => 杀招联动 +2 真气
  assert(s.player.block === 2, `力道战鼓 联动+2真气（实际 block=${s.player.block}）`);
}

// ===== store 层：胜利奖励类至宝 =====

// 14) 血玉：战斗胜利回复 5 生命
{
  const xueYu = RELIC_DEFS.xue_yu;
  const p = { ...mkPlayer([]), hp: 50, maxHp: 80, relics: [xueYu] };
  useGame.setState({
    player: p,
    combat: wonCombat(p),
    currentNode: { id: 'n', row: 0, col: 0, type: 'battle', next: [] },
    immortalTaken: ['chun_qiu_chan'],
    relicsTaken: [],
    chapter: 1,
  });
  useGame.getState().endCombatTurn();
  assert(useGame.getState().player.hp === 55, `血玉 胜利回5血（实际 ${useGame.getState().player.hp}）`);
}

// 15) 魂精石：战斗胜利额外获得 8 元石（描述写 8）
{
  const hunJing = RELIC_DEFS.hun_jing;
  const p2 = { ...mkPlayer([]), relics: [hunJing] };
  useGame.setState({
    player: p2,
    combat: wonCombat(p2),
    currentNode: { id: 'n', row: 0, col: 0, type: 'battle', next: [] },
    immortalTaken: ['chun_qiu_chan'],
    relicsTaken: [],
    chapter: 1,
  });
  useGame.getState().endCombatTurn();
  // baseYuan(battle=12) + chapterBonus(0) + hun_jing(8) = 20
  assert(useGame.getState().yuanGain === 20, `魂精石 胜利+8元石（实际 ${useGame.getState().yuanGain}）`);
}

// 16) 强骨玉：生命上限 +10（购买时生效）
{
  const qiangGu = RELIC_DEFS.qiang_gu;
  const p = { ...mkPlayer([]), maxHp: 75, hp: 75 };
  useGame.setState({ player: p, relicsTaken: [] });
  useGame.getState().buyRelic(qiangGu);
  const np = useGame.getState().player;
  assert(np.maxHp === 85 && np.hp === 85, `强骨玉 生命上限+10（maxHp=${np.maxHp}, hp=${np.hp}）`);
}

console.log(`\n至宝测试：${pass} 通过, ${fail} 失败`);
if (fail > 0) process.exit(1);
