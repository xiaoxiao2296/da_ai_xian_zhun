import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { useGame, MAX_CHAPTER, HIDDEN_CHAPTER } from '../store/gameStore';
import type { MapNode, MapNodeType } from '../game/types';
import CollectionPanel from '../components/CollectionPanel';
import LevelBadge from '../components/LevelBadge';

const NODE_ICON: Record<MapNodeType, string> = {
  battle: '⚔', elite: '💀', shop: '🛒', rest: '🔥', event: '❓', boss: '👑',
};
const NODE_NAME: Record<MapNodeType, string> = {
  battle: '战斗', elite: '精英', shop: '商铺', rest: '休整', event: '奇遇', boss: '蛊尊',
};

// 全部节点打平为 id -> node 查找表
function flatten(map: { rows: MapNode[][] }): Map<MapNode['id'], MapNode> {
  const m = new Map<string, MapNode>();
  for (const row of map.rows) for (const n of row) m.set(n.id, n);
  return m;
}

export default function MapScene() {
  const { map, selectNode, currentNode, player, committedBattleNode, setShowSettings } = useGame();
  const [showCollection, setShowCollection] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const nodeEls = useRef<Map<string, HTMLButtonElement>>(new Map());
  // 拖动状态：基于画布原生滚动（scrollTop/scrollLeft）实现平移，
  // 由浏览器自动处理边界与溢出，不再依赖手动测量与 transform，避免「拖不动 / 滚轮无效」。
  const drag = useRef({ active: false, moved: false, startX: 0, startY: 0, startScrollX: 0, startScrollY: 0 });

  // 将指定节点滚动到可视区中央。
  // getBoundingClientRect 返回缩放后屏幕坐标（phone-screen 有 transform:scale），
  // scrollTop 是布局坐标，需用 scale 换回布局坐标再计算。
  const centerOn = (nodeId: string) => {
    const el = canvasRef.current;
    const target = document.getElementById('map-node-' + nodeId);
    if (!el || !target) return;
    const elRect = el.getBoundingClientRect();
    const tgRect = target.getBoundingClientRect();
    const scale = elRect.width && el.offsetWidth ? elRect.width / el.offsetWidth : 1;
    const dy = (tgRect.top - elRect.top) / scale;
    const canvasH = el.offsetHeight; // 布局高度（未缩放）
    const th = target.offsetHeight;   // 布局高度
    el.scrollTop = el.scrollTop + dy - (canvasH - th) / 2;
  };

  if (!map) return null;

  // 可走节点：当前节点为 null（章节开始）则首行全部可选；
  // 否则默认走当前节点的 next；
  // 若 committedBattleNode 匹配（存档恢复后，已选择但未完成的战斗），
  // 仅该节点自身可走——下一层不暴露，兄弟节点自然被隔离。
  const canReenter = committedBattleNode && currentNode && committedBattleNode === currentNode.id;
  const reachableBase = currentNode
    ? currentNode.next
    : map.rows[0].map((n) => n.id);
  const reachable = canReenter ? [currentNode!.id] : reachableBase;

  // 当前所在行（无当前节点=章节开始，视为 -1）
  const currentRow = currentNode
    ? map.rows.findIndex((r) => r.some((n) => n.id === currentNode.id))
    : -1;

  // 仅渲染：已选路线（走过的层只显示已访问节点）+ 下一层可选节点；更远的后续路段不渲染
  const nodeMap = flatten(map);

  // 绘制节点连线（路线）。用 getBoundingClientRect 计算屏幕坐标差避免 offsetTop 被 .map-row 干扰。
  const drawLines = () => {
    const svg = svgRef.current;
    const inner = innerRef.current;
    if (!svg || !inner) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.setAttribute('width', String(inner.scrollWidth));
    svg.setAttribute('height', String(inner.scrollHeight));
    const innerRect = inner.getBoundingClientRect();
    for (const row of map.rows) {
      for (const node of row) {
        const a = nodeEls.current.get(node.id);
        if (!a) continue;
        const aRect = a.getBoundingClientRect();
        const x1 = aRect.left - innerRect.left + aRect.width / 2;
        const y1 = aRect.top - innerRect.top + aRect.height / 2;
        for (const nid of node.next) {
          const b = nodeEls.current.get(nid);
          if (!b) continue;
          const bRect = b.getBoundingClientRect();
          const x2 = bRect.left - innerRect.left + bRect.width / 2;
          const y2 = bRect.top - innerRect.top + bRect.height / 2;
          const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
          line.setAttribute('x1', String(x1));
          line.setAttribute('y1', String(y1));
          line.setAttribute('x2', String(x2));
          line.setAttribute('y2', String(y2));
          // 已走过的路径高亮，其余暗淡
          const onPath = node.visited && (nodeMap.get(nid)?.visited || reachable.includes(nid));
          line.setAttribute('class', onPath ? 'map-link link-active' : 'map-link');
          svg.appendChild(line);
        }
      }
    }
  };

  useLayoutEffect(() => {
    drawLines();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, currentNode?.id]);

  // 挂载后自动滚动到当前节点：延迟确保 flex 布局 + 按钮渲染全部完成
  useEffect(() => {
    const targetId = currentNode ? currentNode.id : map.rows[0][0]?.id ?? '';
    const timer = setTimeout(() => centerOn(targetId), 100);
    return () => clearTimeout(timer);
  }, [currentNode?.id]);

  // 窗口/字体等变化后重绘连线
  useEffect(() => {
    const onResize = () => drawLines();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  // 用 window 监听拖拽过程，指针移出画布也能继续平移
  const onWindowMove = (e: PointerEvent) => {
    const el = canvasRef.current;
    if (!el || !drag.current.active) return;
    const dxScreen = e.clientX - drag.current.startX;
    const dyScreen = e.clientY - drag.current.startY;
    // 仅当移动超过阈值才视为拖拽：避免点击时的微小抖动被误判，导致 click 被取消（点了没反应）
    if (Math.abs(dxScreen) + Math.abs(dyScreen) > 5) drag.current.moved = true;
    // 设备框整体被 transform: scale() 缩放，屏幕位移需换算回画布本地坐标，保证 1:1 跟手
    const rect = el.getBoundingClientRect();
    const scale = rect.width && el.offsetWidth ? rect.width / el.offsetWidth : 1;
    // 抓住内容拖动：指针下移 → 内容下移 → 向上滚动（scrollTop 减小）；浏览器自动夹在 [0, maxScroll]
    el.scrollTop = drag.current.startScrollY - dyScreen / scale;
    el.scrollLeft = drag.current.startScrollX - dxScreen / scale;
  };
  const onWindowUp = () => {
    drag.current.active = false;
    canvasRef.current?.classList.remove('dragging');
    window.removeEventListener('pointermove', onWindowMove);
    window.removeEventListener('pointerup', onWindowUp);
  };
  const onPointerDown = (e: ReactPointerEvent) => {
    const el = canvasRef.current;
    if (!el) return;
    drag.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      startScrollX: el.scrollLeft,
      startScrollY: el.scrollTop,
    };
    el.classList.add('dragging');
    window.addEventListener('pointermove', onWindowMove);
    window.addEventListener('pointerup', onWindowUp);
  };

  const handleSelect = (node: MapNode) => {
    if (drag.current.moved) return; // 拖拽误触：不触发点击
    selectNode(node);
  };

  return (
    <div className="scene map-scene">
      <div className="map-header">
        <div>
          {map.chapter >= HIDDEN_CHAPTER
            ? <span className="layer-hidden">🌌 {map.sceneName} · 隐藏秘境</span>
            : <>第 {map.chapter} / {MAX_CHAPTER} 章 · {map.sceneName} · {map.region}{map.chapter >= MAX_CHAPTER && <span className="layer-final"> · 绝巅</span>}</>}
        </div>
        <div className="player-mini">
          生命 {player.hp}/{player.maxHp} ｜ 元石 {player.yuanStone} ｜ 蛊虫 {player.deck.length} ｜ 至宝 {player.relics.length}
          <LevelBadge />
          <button className="btn-collection" onClick={() => setShowCollection(true)}>查看蛊虫/至宝</button>
          <button className="btn-collection" onClick={() => setShowSettings(true)}>⚙ 设置</button>
        </div>
      </div>

      <div className="map-hint">拖动或滚轮浏览路线 · 金框为可前往节点</div>

      <div className="map-canvas-wrap">
        <div
          className="map-canvas"
          ref={canvasRef}
          onPointerDown={onPointerDown}
        >
          <div className="map-canvas-inner" ref={innerRef}>
            <svg className="map-links" ref={svgRef} />
            {map.rows.map((row, ri) => {
              // 更远的后续路段不渲染
              if (ri > currentRow + 1) return null;
              const isNextLayer = ri === currentRow + 1;
              const showNodes = row.filter((node) => {
                if (ri <= currentRow) return node.visited;            // 已选路线（走过未选中分支隐藏）
                if (isNextLayer) return reachable.includes(node.id);  // 下一层可选节点
                return false;
              });
              if (showNodes.length === 0) return null;
              return (
                <div className="map-row" key={ri}>
                  {showNodes.map((node: MapNode) => {
                    const canGo = reachable.includes(node.id);
                    const isCurrent = currentNode?.id === node.id;
                    // 读档重入场景：当前节点即「可前往」节点，用金框(reachable)突出显示，
                    // 不再叠加 current(玉框)/visited(灰化)，否则会盖掉金框、看起来不可点
                    const asReenter = canReenter && isCurrent;
                    return (
                      <button
                        key={node.id}
                        ref={(el) => {
                          if (el) nodeEls.current.set(node.id, el);
                          else nodeEls.current.delete(node.id);
                        }}
                        id={`map-node-${node.id}`}
                        className={`map-node type-${node.type} ${canGo ? 'reachable' : ''} ${isCurrent && !asReenter ? 'current' : ''} ${node.visited && !asReenter ? 'visited' : ''}`}
                        disabled={!canGo}
                        onClick={() => handleSelect(node)}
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
      </div>

      {showCollection && <CollectionPanel onClose={() => setShowCollection(false)} />}
    </div>
  );
}
