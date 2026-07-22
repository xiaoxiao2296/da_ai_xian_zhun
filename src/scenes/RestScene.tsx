import { useGame } from '../store/gameStore';
import CardView from '../components/Card';
import CollectionPanel from '../components/CollectionPanel';
import { useState } from 'react';
import { useConfirmClick } from './useConfirmClick';
import { applyUpgrade } from '../game/combat';

type RestTab = 'heal' | 'upgrade';

export default function RestScene() {
  const { player, restHeal, restUpgrade, setShowSettings } = useGame();
  const [tab, setTab] = useState<RestTab>('heal');
  const [showCollection, setShowCollection] = useState(false);
  const { selected, pick, handleBackgroundClick } = useConfirmClick();
  const healAmount = Math.ceil(player.maxHp * 0.3);

  return (
    <div className="scene rest-scene" onClick={handleBackgroundClick}>
      <div className="map-header">
        <div>
          <h2 className="scene-title">🔥 休整 · 开窍</h2>
        </div>
        <div className="player-mini">
          生命 {player.hp}/{player.maxHp} ｜ 元石 {player.yuanStone} ｜ 蛊虫 {player.deck.length} ｜ 至宝 {player.relics.length}
          <button className="btn-collection" onClick={() => setShowCollection(true)}>查看蛊虫/至宝</button>
          <button className="btn-collection" onClick={() => setShowSettings(true)}>⚙ 设置</button>
        </div>
      </div>
      <p className="rest-tip">静修一处，或炼化一蛊。</p>

      {/* Tab 切换 */}
      <div className="rest-tabs">
        <button className={`rest-tab ${tab === 'heal' ? 'active' : ''}`} onClick={() => setTab('heal')}>
          静修回气
        </button>
        <button className={`rest-tab ${tab === 'upgrade' ? 'active' : ''}`} onClick={() => setTab('upgrade')}>
          炼化精进
        </button>
      </div>

      {/* 静修回气 */}
      {tab === 'heal' && (
        <div className="rest-actions">
          <button className="rest-btn" onClick={restHeal}>
            <strong>静修回气</strong>
            <span>恢复 {healAmount} 点生命（{player.hp}→{Math.min(player.maxHp, player.hp + healAmount)}）</span>
          </button>
        </div>
      )}

      {/* 炼化精进（强化卡牌） */}
      {tab === 'upgrade' && (
        <div className="rest-upgrade">
          <p className="reward-tip">选择要强化的蛊虫：</p>
          <div className="reward-cards">
            {player.deck.filter((c) => !c.upgraded).map((c) => {
              const isSel = selected === c.id;
              const previewCard = isSel ? applyUpgrade(c, c.upgrade || {}) : c;
              return (
                <CardView key={c.id} card={previewCard} selected={isSel} onClick={() => pick(c.id, () => restUpgrade(c))} />
              );
            })}
          </div>
        </div>
      )}
      {showCollection && <CollectionPanel onClose={() => setShowCollection(false)} />}
    </div>
  );
}
