import { useGame, rarityLabel } from '../store/gameStore';
import CardView from '../components/Card';
import RelicCard from '../components/RelicCard';
import { useState } from 'react';
import type { Relic, Rarity } from '../game/types';

type RestTab = 'heal' | 'upgrade' | 'forge';

export default function RestScene() {
  const { player, restHeal, restUpgrade, forgeRelic } = useGame();
  const [tab, setTab] = useState<RestTab>('heal');
  const [forgeMsg, setForgeMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const healAmount = Math.ceil(player.maxHp * 0.3);

  const handleForge = (relic: Relic) => {
    const result = forgeRelic(relic);
    setForgeMsg({ text: result.msg, ok: result.ok });
    if (result.ok) setTimeout(() => setForgeMsg(null), 2000);
    else setTimeout(() => setForgeMsg(null), 3000);
  };

  // 可锻造的至宝：有 maxRarity 且未达上限
  const forgeableRelics = player.relics.filter(
    (r) => r.maxRarity && r.rarity !== r.maxRarity
  );

  // 成功率映射
  const successRateMap: Record<string, string> = {
    common: '80%', uncommon: '65%', rare: '50%', epic: '30%',
  };

  return (
    <div className="scene rest-scene">
      <h2 className="scene-title">🔥 休整 · 开窍</h2>
      <p className="rest-tip">静修一处，或炼化一蛊，或锻造至宝。</p>

      {/* Tab 切换 */}
      <div className="rest-tabs">
        <button className={`rest-tab ${tab === 'heal' ? 'active' : ''}`} onClick={() => setTab('heal')}>
          静修回气
        </button>
        <button className={`rest-tab ${tab === 'upgrade' ? 'active' : ''}`} onClick={() => setTab('upgrade')}>
          炼化精进
        </button>
        <button className={`rest-tab ${tab === 'forge' ? 'active' : ''}`} onClick={() => { setTab('forge'); setForgeMsg(null); }}>
          锻造至宝
        </button>
      </div>

      {/* 消息提示 */}
      {forgeMsg && (
        <div className={`rest-msg ${forgeMsg.ok ? 'msg-success' : 'msg-fail'}`}>
          {forgeMsg.text}
        </div>
      )}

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
            {player.deck.filter((c) => !c.upgraded).map((c) => (
              <CardView key={c.id} card={c} onClick={() => restUpgrade(c)} />
            ))}
          </div>
        </div>
      )}

      {/* 锻造至宝 */}
      {tab === 'forge' && (
        <div className="rest-forge">
          {forgeableRelics.length === 0 ? (
            <p className="rest-tip">当前没有可锻造的至宝。</p>
          ) : (
            <>
              <p className="reward-tip">选择要锻造的至宝（提升稀有度与效果）：</p>
              <div className="forge-relics">
                {forgeableRelics.map((relic) => {
                  const nextRarity = getNextRarity(relic.rarity);
                  const rate = successRateMap[relic.rarity] || '50%';
                  const cost = relic.forgeCost || 50;
                  const canAfford = player.yuanStone >= cost;
                  return (
                    <button
                      key={relic.id}
                      className={`forge-relic-item ${!canAfford ? 'forge-disabled' : ''}`}
                      onClick={() => canAfford && handleForge(relic)}
                      disabled={!canAfford}
                      title={!canAfford ? `元石不足，需要 ${cost}` : undefined}
                    >
                      <RelicCard relic={relic} />
                      <div className="forge-info">
                        <span className="forge-path">
                          {rarityLabel(relic.rarity)} → {rarityLabel(nextRarity)}
                        </span>
                        <span className={`forge-rate ${rate === '30%' ? 'rate-danger' : ''}`}>
                          成功率 {rate}
                        </span>
                        <span className="forge-cost">
                          消耗 {cost} 元石
                          {!canAfford && <span className="cost-short">（不足）</span>}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {/* 已满级的至宝展示 */}
          {player.relics.filter((r) => r.maxRarity && r.rarity === r.maxRarity).length > 0 && (
            <div className="forge-maxed">
              <p className="reward-tip">已达最高稀有度的至宝：</p>
              {player.relics.filter((r) => r.maxRarity && r.rarity === r.maxRarity).map((relic) => (
                <div key={relic.id} className="forge-relic-item forge-maxed-item">
                  <RelicCard relic={relic} />
                  <div className="forge-info">
                    <span className="forge-path maxed">{rarityLabel(relic.rarity)} — 已满级</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// 获取下一级稀有度
function getNextRarity(r: Rarity): Rarity {
  const order: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
  const idx = order.indexOf(r);
  return idx >= 0 && idx < order.length - 1 ? order[idx + 1] : r;
}
