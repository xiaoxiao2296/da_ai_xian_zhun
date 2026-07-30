// 整链路冒烟测试：验证能真正逐层向上爬塔（而非卡在第一层）
import { useGame } from '../store/gameStore';
import type { MapNode } from '../game/types';

let pass = 0, fail = 0;
function assert(c: boolean, m: string) {
  if (c) { pass++; console.log('  ✅', m); } else { fail++; console.log('  ❌', m); }
}

const s = useGame.getState();
s.startGame();
const get = useGame.getState;

assert(get().scene === 'map', '开始游戏进入地图');

// 爬塔主循环：从首行开始，沿 next 逐层前进直到 boss 或死亡
let current: MapNode | null = get().map!.rows[0][0];
// 进入首节点
s.selectNode(current);
let guard = 0;
let visitedRows = new Set<number>();

while (guard < 100) {
  guard++;
  const scene = get().scene;

  if (scene === 'battle') {
    // 自动打牌直到结束：优先打攻击/可用牌中费用最高的（更聪明的贪心）
    let g2 = 0;
    while (get().combat && !get().combat!.over && g2 < 300) {
      const combat = get().combat!;
      const playable = combat.hand
        .map((c, idx) => ({ c, idx }))
        .filter((x) => x.c.cost <= combat.player.energy);
      if (playable.length > 0) {
        // 选费用最高者，尽量打出更多价值
        playable.sort((a, b) => b.c.cost - a.c.cost);
        get().playHandCard(playable[0].idx);
      } else {
        get().endCombatTurn();
      }
      g2++;
    }
    if (get().combat!.result === 'lose') {
      // 弱策略中途阵亡属正常（高难 7 章），记为告警但不阻断流程验证
      console.log('  ⚠️ 中途阵亡（弱策略下高难 BOS 正常失败）');
      break;
    }
    // 胜利 → 选第一张奖励
    get().chooseReward(get().rewardCards[0] || null);
    visitedRows.add(current!.row);
    // 沿 next 前进
    current = get().map!.rows.flat().find((n) => current!.next.includes(n.id)) || null;
    if (!current) break;
    s.selectNode(current);
  } else if (scene === 'event') {
    get().resolveEvent(0);
    // 奇遇奖励需经确认窗口收下（false=收下）后才结算经验并推进
    if (get().eventReward) get().dismissEventReward(false);
    current = get().map!.rows.flat().find((n) => current!.next.includes(n.id)) || null;
    if (!current) break;
    s.selectNode(current);
  } else if (scene === 'shop' || scene === 'rest') {
    get().leaveNode();
    current = get().map!.rows.flat().find((n) => current!.next.includes(n.id)) || null;
    if (!current) break;
    s.selectNode(current);
  } else if (scene === 'reward') {
    get().chooseReward(get().rewardCards[0] || null);
  } else if (scene === 'result') {
    break;
  } else if (scene === 'map') {
    // 当前 node 已处理，找下一节点
    current = get().map!.rows.flat().find((n) => current && current.next.includes(n.id)) || null;
    if (!current) break;
    s.selectNode(current);
  }
}

assert(visitedRows.size >= 2, `能爬过多层 (访问行数 ${visitedRows.size})`);
assert(get().scene === 'result', `最终到达结算场景 (${get().scene})`);
// 验证不再卡在第一层：至少推进到了第 2 行之后
assert((current?.row ?? 0) >= 1 || get().resultWin, `已脱离首层 (当前行 ${current?.row})`);

console.log(`\n爬塔流程测试：${pass} 通过, ${fail} 失败`);
if (fail > 0) process.exit(1);
