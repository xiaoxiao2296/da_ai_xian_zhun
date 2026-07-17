import type { GameMap, MapNode, MapNodeType, Region } from './types';
import { shuffle, uid } from './combat';

const REGIONS: Region[] = ['中州', '北原', '南疆', '西漠', '东海'];

// 章节场景名（对应设计文档 7 大关卡），索引 chapter-1
const CHAPTER_SCENES: string[] = [
  '青茅山',   // 第一章·青茅山（古月山寨）
  '三王山',   // 第二章·三王山（仙蛊遗迹）
  '义天山',   // 第三章·义天山（正魔战场）
  '王庭福地', // 第四章·王庭福地（真阳楼）
  '逆流河',   // 第五章·逆流河（大雪山→逆流河）
  '天庭',     // 第六章·天庭（天庭战场）
  '疯魔窟',   // 第七章·疯魔窟
];
const HIDDEN_SCENE = '混沌秘境'; // 隐藏层场景名

// 各节点类型权重（决定随机分布）
const TYPE_WEIGHTS: Record<MapNodeType, number> = {
  battle: 45,
  elite: 12,
  shop: 10,
  rest: 12,
  event: 21,
  boss: 0, // boss 仅末行
};

const NODE_TYPES = Object.keys(TYPE_WEIGHTS) as MapNodeType[];

function weightedType(): MapNodeType {
  const total = NODE_TYPES.reduce((s, t) => s + TYPE_WEIGHTS[t], 0);
  let r = Math.random() * total;
  for (const t of NODE_TYPES) {
    r -= TYPE_WEIGHTS[t];
    if (r <= 0) return t;
  }
  return 'battle';
}

// 章节行数（8-15）
function chapterRows(chapter: number): number {
  const base = 8 + ((chapter - 1) % 3) * 2; // 8,10,12...
  return Math.min(15, base + Math.floor(Math.random() * 3));
}

// 每行列数 2-4
function rowCols(): number {
  return 2 + Math.floor(Math.random() * 3);
}

export function generateMap(chapter: number): GameMap {
  const rowsCount = chapterRows(chapter);
  const region = REGIONS[(chapter - 1) % REGIONS.length];
  const sceneName = chapter >= 8 ? HIDDEN_SCENE : (CHAPTER_SCENES[(chapter - 1) % CHAPTER_SCENES.length] || `第${chapter}章`);
  const rows: MapNode[][] = [];

  for (let r = 0; r < rowsCount; r++) {
    const isFirst = r === 0;
    const isLast = r === rowsCount - 1;
    const cols = isFirst || isLast ? 1 : rowCols();
    const row: MapNode[] = [];
    for (let c = 0; c < cols; c++) {
      let type: MapNodeType;
      if (isFirst) type = 'battle';
      else if (isLast) type = 'boss';
      else type = weightedType();
      row.push({
        id: uid('node'),
        row: r,
        col: c,
        type,
        next: [],
      });
    }
    rows.push(row);
  }

  // 构建连线：每行节点连向下一行 1-2 个邻居
  for (let r = 0; r < rowsCount - 1; r++) {
    const cur = rows[r];
    const nxt = rows[r + 1];
    const ratio = nxt.length / cur.length;
    for (const node of cur) {
      // 目标索引范围
      const center = Math.floor(node.col * ratio);
      const targets = new Set<number>();
      targets.add(Math.max(0, Math.min(nxt.length - 1, center)));
      if (Math.random() < 0.5) {
        const alt = center + (Math.random() < 0.5 ? -1 : 1);
        if (alt >= 0 && alt < nxt.length) targets.add(alt);
      }
      node.next = [...targets].map((i) => nxt[i].id);
    }
    // 保证下一行每个节点都有入边
    const covered = new Set(cur.flatMap((n) => n.next));
    for (let i = 0; i < nxt.length; i++) {
      const id = nxt[i].id;
      if (!covered.has(id)) {
        // 连一个最近的当前行节点
        const src = cur[Math.min(cur.length - 1, Math.floor(i / ratio))];
        if (!src.next.includes(id)) src.next.push(id);
      }
    }
  }

  return { chapter, region, sceneName, rows };
}
