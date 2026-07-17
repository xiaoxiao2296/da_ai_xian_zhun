import { useState } from 'react';
import { useGame, MAX_CHAPTER, HIDDEN_CHAPTER } from '../store/gameStore';
import type { MapNode, MapNodeType } from '../game/types';
import CollectionPanel from '../components/CollectionPanel';

const NODE_ICON: Record<MapNodeType, string> = {
  battle: '⚔', elite: '💀', shop: '🛒', rest: '🔥', event: '❓', boss: '👑',
};
const NODE_NAME: Record<MapNodeType, string> = {
  battle: '战斗', elite: '精英', shop: '商铺', rest: '休整', event: '奇遇', boss: '蛊尊',
};

export default function MapScene() {
  const { map, selectNode, currentNode, player } = useGame();
  const [showCollection, setShowCollection] = useState(false);
  if (!map) return null;

  // 可走节点：当前节点为 null（章节开始）则首行；否则当前节点的 next
  const reachable = currentNode
    ? currentNode.next
    : map.rows[0].map((n) => n.id);

  // 仅显示「走过的层 + 下一层」：当前所在行（含历史层）与下一行可见，更上层隐藏
  const currentRow = currentNode
    ? map.rows.findIndex((r) => r.some((n) => n.id === currentNode.id))
    : -1;
  const visibleUntil = currentRow + 1;

  return (
    <div className="scene map-scene">
      <div className="map-header">
        <div>
          {map.chapter >= HIDDEN_CHAPTER
            ? <span className="layer-hidden">🌌 {map.sceneName} · 隐藏秘境</span>
            : <>第 {map.chapter} / {MAX_CHAPTER} 章 · {map.sceneName} · {map.region}{map.chapter >= MAX_CHAPTER && <span className="layer-final"> · 绝巅</span>}</>}
        </div>
        <div className="player-mini">
          生命 {player.hp}/{player.maxHp} ｜ 元石 {player.yuanStone} ｜ 牌组 {player.deck.length} ｜ 至宝 {player.relics.length}
          <button className="btn-collection" onClick={() => setShowCollection(true)}>查看蛊虫/至宝</button>
        </div>
      </div>

      {showCollection && <CollectionPanel onClose={() => setShowCollection(false)} />}

      <div className="map-rows">
        {map.rows.map((row, ri) => {
          if (ri > visibleUntil) return null; // 更上层（未到达）隐藏
          const isNextLayer = ri === currentRow + 1;
          return (
            <div className="map-row" key={ri}>
              {row.map((node: MapNode) => {
                // 走过的层（含当前层）只显示已访问的路径节点；下一层只显示可前往节点；其余隐藏
                if (ri <= currentRow) {
                  if (!node.visited) return null;
                } else if (isNextLayer) {
                  if (!reachable.includes(node.id)) return null;
                } else {
                  return null;
                }
                const canGo = reachable.includes(node.id);
                const isCurrent = currentNode?.id === node.id;
                return (
                  <button
                    key={node.id}
                    className={`map-node type-${node.type} ${canGo ? 'reachable' : ''} ${isCurrent ? 'current' : ''}`}
                    disabled={!canGo}
                    onClick={() => selectNode(node)}
                    title={NODE_NAME[node.type]}
                  >
                    <span className="node-icon">{NODE_ICON[node.type]}</span>
                    <span className="node-label">{NODE_NAME[node.type]}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
