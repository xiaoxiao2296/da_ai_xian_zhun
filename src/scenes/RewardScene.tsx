import { useState } from 'react';
import { useGame } from '../store/gameStore';
import CardView from '../components/Card';
import RelicCard from '../components/RelicCard';
import CollectionPanel from '../components/CollectionPanel';
import LevelBadge from '../components/LevelBadge';
import { useConfirmClick } from './useConfirmClick';

export default function RewardScene() {
  const { rewardCards, rewardRelic, yuanGain, chooseReward, acceptRelic, player, setShowSettings } = useGame();
  const [showCollection, setShowCollection] = useState(false);
  const [relicTaken, setRelicTaken] = useState(false);
  const [cardTaken, setCardTaken] = useState(false);
  const { selected, pick, handleBackgroundClick } = useConfirmClick();

  const hasRelic = !!rewardRelic;
  const hasCards = rewardCards.length > 0;

  return (
    <div className="scene reward-scene" onClick={handleBackgroundClick}>
      <div className="map-header">
        <div className="reward-head-left">
          <h2 className="scene-title">战斗胜利 · 打扫残局</h2>
        </div>
        <div className="player-mini">
          生命 {player.hp}/{player.maxHp} ｜ 元石 {player.yuanStone} ｜ 蛊虫 {player.deck.length} ｜ 至宝 {player.relics.length}
          <LevelBadge />
          <button className="btn-collection" onClick={() => setShowCollection(true)}>查看蛊虫/至宝</button>
          <button className="btn-collection" onClick={() => setShowSettings(true)}>⚙ 设置</button>
        </div>
      </div>

      <p className="reward-yuan">获得元石 +{yuanGain}</p>

      <div className="reward-body">
        <div className="reward-row">
          {/* 至宝奖励区块：无至宝时整块隐藏，不显示相关文本 */}
          {hasRelic && (
            <section className="reward-block reward-block-relic">
              <div className="reward-block-head">
                <span className="reward-block-title">至宝奖励</span>
                <span className="reward-block-hint">点击至宝即可炼化入体</span>
              </div>
              <div className="reward-block-content">
                <RelicCard
                  relic={rewardRelic}
                  selected={selected === 'reward-relic'}
                  onClick={() => pick('reward-relic', () => { acceptRelic(); setRelicTaken(true); })}
                />
                {relicTaken && <span className="reward-empty">已炼化此至宝</span>}
              </div>
            </section>
          )}

          {/* 蛊虫奖励区块 */}
          <section className="reward-block reward-block-cards">
            <div className="reward-block-head">
              <span className="reward-block-title">蛊虫奖励</span>
              {hasCards && <span className="reward-block-hint">选择一枚炼化入体（仅可炼化一枚）</span>}
            </div>
            <div className="reward-block-content">
              {hasCards ? (
                <div className="reward-cards">
                  {rewardCards.map((c) => (
                    <CardView key={c.id} card={c} selected={selected === c.id} onClick={() => pick(c.id, () => { chooseReward(c); setCardTaken(true); })} />
                  ))}
                </div>
              ) : (
                <span className="reward-empty">{cardTaken ? '已炼化一枚蛊虫' : '本次无蛊虫奖励'}</span>
              )}
            </div>
          </section>
        </div>

      </div>
      <div className="levelup-footer">
        <button className="btn-skip" onClick={() => chooseReward(null)}>跳过</button>
      </div>

      {showCollection && <CollectionPanel onClose={() => setShowCollection(false)} />}
    </div>
  );
}
