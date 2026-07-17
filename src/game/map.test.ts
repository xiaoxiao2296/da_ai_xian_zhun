import { generateMap } from './map';
import type { MapNode } from './types';

let pass = 0, fail = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { pass++; console.log('  ✅', msg); }
  else { fail++; console.log('  ❌', msg); }
}

const m = generateMap(1);
const rows = m.rows;
const firstRow = rows[0];
const lastRow = rows[rows.length - 1];

assert(rows.length >= 8 && rows.length <= 15, `章节行数 8-15 (实际 ${rows.length})`);
assert(firstRow.length === 1 && firstRow[0].type === 'battle', '首行单节点且为 battle');
assert(lastRow.length === 1 && lastRow[0].type === 'boss', '末行单节点且为 boss');

// 所有连线有效（指向存在的节点）
const allIds = new Set(rows.flat().map((n) => n.id));
let validEdges = true;
for (const row of rows) for (const n of row) {
  for (const nx of n.next) if (!allIds.has(nx)) validEdges = false;
}
assert(validEdges, '所有连线指向有效节点');

// 下一行每个节点都有入边
let allCovered = true;
for (let r = 0; r < rows.length - 1; r++) {
  const covered = new Set(rows[r].flatMap((n: MapNode) => n.next));
  for (const n of rows[r + 1]) if (!covered.has(n.id)) allCovered = false;
}
assert(allCovered, '下一行每个节点都有入边');

// 节点类型来自枚举
const validTypes = new Set(['battle', 'elite', 'shop', 'rest', 'event', 'boss']);
let typesOk = true;
for (const row of rows) for (const n of row) if (!validTypes.has(n.type)) typesOk = false;
assert(typesOk, '节点类型合法');

// 多次生成都有 boss
let bossOk = true;
for (let i = 0; i < 20; i++) {
  const mm = generateMap(2);
  const lr = mm.rows[mm.rows.length - 1];
  if (lr.length !== 1 || lr[0].type !== 'boss') bossOk = false;
}
assert(bossOk, '多次生成末行均为 boss');

// 随机性：两次生成不完全相同
const a = JSON.stringify(generateMap(1));
const b = JSON.stringify(generateMap(1));
assert(a !== b, '地图生成具有随机性');

console.log(`\n地图测试：${pass} 通过, ${fail} 失败`);
if (fail > 0) process.exit(1);
