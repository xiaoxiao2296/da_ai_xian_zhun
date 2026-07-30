import { useState } from 'react';
import { useGame } from '../store/gameStore';
import { MAX_LEVEL, expToNext } from '../game/leveling';
import type { LevelUpHistoryEntry } from '../game/types';

function historyDisplay(entry: LevelUpHistoryEntry) {
  if (entry.option.kind === 'perk') {
    return { name: entry.option.perk.name, desc: entry.option.perk.desc, kindCls: 'history-perk', kindLabel: '突破' };
  }
  return { name: entry.option.move.name, desc: `${entry.option.move.desc}（仙元 ${entry.option.move.cost}）`, kindCls: 'history-killer', kindLabel: '杀招' };
}

export default function LevelBadge() {
  const player = useGame((s) => s.player);
  const level = player.level;
  const exp = player.exp;
  const need = expToNext(level);
  const max = level >= MAX_LEVEL;
  const pct = max ? 100 : Math.min(100, Math.round((exp / need) * 100));
  const [showHistory, setShowHistory] = useState(false);

  const history = player.levelUpHistory ?? [];
  const hasHistory = history.length > 0;

  return (
    <>
      <div
        className="level-badge"
        onClick={() => setShowHistory(true)}
        title="点击查看各转数提升详情"
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setShowHistory(true); }}
      >
        <div className="level-num">{max ? `${level}转·圆满` : `${level}转`}</div>
        <div className="level-exp">
          <div className="level-exp-bar">
            <div className="level-exp-fill" style={{ width: `${pct}%` }} />
          </div>
          <span className="level-exp-text">{max ? '已臻巅峰' : `经验 ${exp}/${need}`}</span>
        </div>
      </div>

      {showHistory && (
        <div className="level-history-overlay" onClick={() => setShowHistory(false)}>
          <div className="level-history-modal" onClick={(e) => e.stopPropagation()}>
            <div className="level-history-head">
              <span className="level-history-title">转数晋升记录</span>
              <button className="level-history-close" onClick={() => setShowHistory(false)}>✕</button>
            </div>
            <div className="level-history-body">
              {hasHistory ? (
                <ul className="level-history-list">
                  {[...history].reverse().map((entry, i) => {
                    const { name, desc, kindCls, kindLabel } = historyDisplay(entry);
                    return (
                      <li key={i} className={`level-history-item ${kindCls}`}>
                        <span className="history-badge">{kindLabel}</span>
                        <span className="history-level">{entry.level}转</span>
                        <div className="history-info">
                          <span className="history-name">{name}</span>
                          <span className="history-desc">{desc}</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="level-history-empty">尚未获得任何突破或杀招</div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
