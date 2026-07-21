import { useState } from 'react';
import { useGame } from '../store/gameStore';
import CardView from '../components/Card';
import CollectionPanel from '../components/CollectionPanel';
import { useConfirmClick } from './useConfirmClick';

export default function RewardScene() {
  const { rewardCards, rewardRelic, yuanGain, chooseReward, player } = useGame();
  const [showCollection, setShowCollection] = useState(false);
  const { selected, pick, handleBackgroundClick } = useConfirmClick();
  return (
    <div className="scene reward-scene" onClick={handleBackgroundClick}>
      <div className="map-header">
        <div className="reward-head-left">
          <h2 className="scene-title">战斗胜利 · 打扫残局</h2>
        </div>
        <div className="player-mini">
          生命 {player.hp}/{player.maxHp} ｜ 元石 {player.yuanStone} ｜ 蛊虫 {player.deck.length} ｜ 至宝 {player.relics.length}
          <button className="btn-collection" onClick={() => setShowCollection(true)}>查看蛊虫/至宝</button>
        </div>
      </div>

      <p className="reward-yuan">获得元石 +{yuanGain}</p>

      {/* 顶部行：至宝 + 跳过按钮（同一行水平对齐），卡牌在下方单独一行 */}
      <div className="reward-top-bar">
        {rewardRelic ? (
          <div className="reward-relic">
            <div className="relic-card">
              <strong>{rewardRelic.name}</strong>
              <p>{rewardRelic.desc}</p>
            </div>
          </div>
        ) : (
          <p className="reward-tip">选择一枚蛊虫炼化入体（或跳过）：</p>
        )}
        <button className="btn-skip" onClick={() => chooseReward(null)}>跳过卡牌奖励</button>
      </div>

      {/* 卡牌区：在至宝/跳过行的下方 */}
      <p className="reward-tip">选择一枚蛊虫炼化入体（或跳过）：</p>
      <div className="reward-pick-row">
        <div className="reward-cards">
          {rewardCards.map((c) => (
            <CardView key={c.id} card={c} selected={selected === c.id} onClick={() => pick(c.id, () => chooseReward(c))} />
          ))}
        </div>
      </div>
      {showCollection && <CollectionPanel onClose={() => setShowCollection(false)} />}
    </div>
  );
}
