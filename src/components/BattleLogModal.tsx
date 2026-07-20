import { useEffect, useRef } from 'react';
import { useDragScroll } from '../hooks/useDragScroll';

interface Props {
  log: string[];
  onClose: () => void;
}

// 战报弹窗：以浮层形式展示完整战斗日志（替代原常驻底部两行战报）。
// 战斗界面与设置面板中的「战报」入口共用此组件。
export default function BattleLogModal({ log, onClose }: Props) {
  const bodyRef = useRef<HTMLDivElement>(null);
  useDragScroll(bodyRef);

  // 始终滚动到底部，展示最新一条战报
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [log.length]);

  // 按「每张牌结算 / 每回合起止」分块：以日志中的"催动 X"（一张牌结算起点）、
  // "第x回合开始" / "第x回合结束"（回合边界）作为分块起点，其后连续效果归入同一块，
  // 块与块之间以分割线分隔。
  const isBlockStart = (l: string) =>
    l.startsWith('催动 ') || l.includes('回合开始') || l.includes('回合结束');
  const blocks: string[][] = [];
  for (const line of log) {
    if (isBlockStart(line) && blocks.length > 0) blocks.push([]);
    if (blocks.length === 0) blocks.push([]);
    blocks[blocks.length - 1].push(line);
  }

  return (
    <div className="collection-overlay" onClick={onClose}>
      <div className="collection-modal battle-modal" onClick={(e) => e.stopPropagation()}>
        <div className="collection-head">
          <div className="collection-title">战报</div>
          <button className="collection-close" onClick={onClose}>✕</button>
        </div>
        <div className="collection-body battle-log-modal-body" ref={bodyRef}>
          {blocks.length === 0 ? (
            <div className="combat-log-empty">暂无战报</div>
          ) : (
            blocks.map((block, bi) => (
              <div className="combat-log-block" key={bi}>
                {block.map((line, i) => (
                  <div
                    className={
                      'combat-log-line' +
                      (line.includes('回合开始') || line.includes('回合结束') ? ' log-turn-head' : '')
                    }
                    key={i}
                  >{line}</div>
                ))}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
