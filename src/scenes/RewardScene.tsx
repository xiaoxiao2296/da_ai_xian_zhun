import { useState } from 'react';
import { useGame } from '../store/gameStore';
import CardView from '../components/Card';
import CollectionPanel from '../components/CollectionPanel';

export default function RewardScene() {
  const { rewardCards, rewardRelic, yuanGain, chooseReward, player } = useGame();
  const [showCollection, setShowCollection] = useState(false);
  return (
    <div className="scene reward-scene">
      <div className="map-header">
        <div className="reward-head-left">
          <h2 className="scene-title">战斗胜利 · 论功行赏</h2>
        </div>
        <div className="player-mini">
          生命 {player.hp}/{player.maxHp} ｜ 元石 {player.yuanStone} ｜ 牌组 {player.deck.length} ｜ 至宝 {player.relics.length}
          <button className="btn-collection" onClick={() => setShowCollection(true)}>查看蛊虫/至宝</button>
        </div>
      </div>

      <p className="reward-yuan">获得元石 +{yuanGain}</p>
      {rewardRelic && (
        <div className="reward-relic">
          <div className="relic-card">
            <strong>{rewardRelic.name}</strong>
            <p>{rewardRelic.desc}</p>
          </div>
        </div>
      )}
      <p className="reward-tip">选择一枚蛊虫纳入牌组（或跳过）：</p>
      <div className="reward-pick-row">
        <div className="reward-cards">
          {rewardCards.map((c) => (
            <CardView key={c.id} card={c} onClick={() => chooseReward(c)} />
          ))}
        </div>
        <div className="reward-actions">
          <button className="btn-skip" onClick={() => chooseReward(null)}>跳过奖励</button>
        </div>
      </div>
      {showCollection && <CollectionPanel onClose={() => setShowCollection(false)} />}
    </div>
  );
}
