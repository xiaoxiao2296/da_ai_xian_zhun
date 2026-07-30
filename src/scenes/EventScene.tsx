import { useGame } from '../store/gameStore';
import CollectionPanel from '../components/CollectionPanel';
import CardView from '../components/Card';
import RelicCard from '../components/RelicCard';
import { useState } from 'react';

export default function EventScene() {
  const { currentEvent, resolveEvent, log, player, setShowSettings, eventReward, dismissEventReward } = useGame();
  const [showCollection, setShowCollection] = useState(false);
  if (!currentEvent) return null;
  return (
    <div className="scene event-scene">
      <div className="map-header">
        <div>
          <h2 className="scene-title">{currentEvent.title}</h2>
        </div>
        <div className="player-mini">
          生命 {player.hp}/{player.maxHp} ｜ 元石 {player.yuanStone} ｜ 蛊虫 {player.deck.length} ｜ 至宝 {player.relics.length}
          <button className="btn-collection" onClick={() => setShowCollection(true)}>查看蛊虫/至宝</button>
          <button className="btn-collection" onClick={() => setShowSettings(true)}>⚙ 设置</button>
        </div>
      </div>
      <p className="event-text">{currentEvent.text}</p>
      {log && !eventReward && <p className="event-result">{log}</p>}
      {/* 奖励确认窗口弹出时，隐藏选项，避免误触 */}
      {!eventReward && (
        <div className="event-options">
          {currentEvent.options.map((opt, i) => (
            <button key={i} className="event-option" onClick={() => resolveEvent(i)}>
              <strong>{opt.label}</strong>
              <span>{opt.desc}</span>
            </button>
          ))}
        </div>
      )}
      {showCollection && <CollectionPanel onClose={() => setShowCollection(false)} />}
      {/* 奇遇所得确认窗口：展示具体获得的蛊虫/至宝，可收下或跳过奖励 */}
      {eventReward && (
        <div className="reward-overlay">
          <div className="reward-modal event-reward-modal">
            <h3 className="reward-modal-title">奇遇所得</h3>
            <p className="reward-modal-msg">{eventReward.msg}</p>
            <div className="reward-modal-items">
              {eventReward.card && <CardView card={eventReward.card} />}
              {eventReward.relic && <RelicCard relic={eventReward.relic} />}
            </div>
            <div className="reward-modal-actions">
              <button className="btn-accept" onClick={() => dismissEventReward(false)}>收下</button>
              <button className="btn-skip" onClick={() => dismissEventReward(true)}>跳过奖励</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
