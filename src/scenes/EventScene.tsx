import { useGame } from '../store/gameStore';
import CollectionPanel from '../components/CollectionPanel';
import { useState } from 'react';

export default function EventScene() {
  const { currentEvent, resolveEvent, log, player, setShowSettings } = useGame();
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
      {log && <p className="event-result">{log}</p>}
      <div className="event-options">
        {currentEvent.options.map((opt, i) => (
          <button key={i} className="event-option" onClick={() => resolveEvent(i)}>
            <strong>{opt.label}</strong>
            <span>{opt.desc}</span>
          </button>
        ))}
      </div>
      {showCollection && <CollectionPanel onClose={() => setShowCollection(false)} />}
    </div>
  );
}
