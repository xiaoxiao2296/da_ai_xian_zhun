import { useGame, cardRankPrice, cardSellPrice } from '../store/gameStore';
import { instantiateCard } from '../game/combat';
import { getRewardPool, getImmortalPool } from '../data/cards';
import { RELIC_DEFS } from '../data/relics';
import { useState, useRef } from 'react';
import CardView from '../components/Card';
import RelicCard from '../components/RelicCard';
import CollectionPanel from '../components/CollectionPanel';
import LevelBadge from '../components/LevelBadge';
import { useDragScroll } from '../hooks/useDragScroll';
import type { Card, Relic } from '../game/types';
import { useConfirmClick } from './useConfirmClick';

export default function ShopScene() {
  const { player, buyCard, buyRelic, relicsTaken, immortalTaken, leaveNode, sellCard, setShowSettings } = useGame();
  const [sold, setSold] = useState(false); // 每个商铺仅可售卖一次
  const [showCollection, setShowCollection] = useState(false);
  const [tab, setTab] = useState<'cards' | 'relics' | 'sell'>('cards');
  const { selected, pick, handleBackgroundClick } = useConfirmClick();
  const shopRef = useRef<HTMLDivElement>(null);
  useDragScroll(shopRef);
  const [stock, setStock] = useState(() => {
    const cards: Card[] = [];
    const used = new Set<string>();
    while (cards.length < 4) {
      const id = getRewardPool()[Math.floor(Math.random() * getRewardPool().length)];
      if (used.has(id)) continue;
      used.add(id);
      cards.push(instantiateCard(id));
    }
    // 仙蛊小概率出现
    if (Math.random() < 0.3) {
      const avail = getImmortalPool().filter((id) => !player.deck.some((c) => c.isImmortal && c.defId === id));
      if (avail.length) cards.push(instantiateCard(avail[Math.floor(Math.random() * avail.length)]));
    }
    // 至宝池：通用至宝 + 玩家牌组中出现的流派专属至宝
    const playerSchools = new Set(player.deck.map((c) => c.school));
    const relics = Object.values(RELIC_DEFS)
      .filter((r) => !relicsTaken.includes(r.id) && (!r.school || playerSchools.has(r.school)))
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    return { cards, relics };
  });

  return (
    <div className="scene shop-scene" ref={shopRef} onClick={handleBackgroundClick}>
      <div className="map-header">
        <div>
          <h2 className="scene-title">游方商铺</h2>
        </div>
        <div className="player-mini">
          生命 {player.hp}/{player.maxHp} ｜ 元石 {player.yuanStone} ｜ 蛊虫 {player.deck.length} ｜ 至宝 {player.relics.length}
          <LevelBadge />
          <button className="btn-collection" onClick={() => setShowCollection(true)}>查看蛊虫/至宝</button>
          <button className="btn-collection" onClick={() => setShowSettings(true)}>⚙ 设置</button>
        </div>
      </div>
      <div className="shop-tabs">
        <button className={`shop-tab ${tab === 'cards' ? 'active' : ''}`} onClick={() => setTab('cards')}>蛊虫</button>
        <button className={`shop-tab ${tab === 'relics' ? 'active' : ''}`} onClick={() => setTab('relics')}>至宝</button>
        <button className={`shop-tab ${tab === 'sell' ? 'active' : ''}`} onClick={() => setTab('sell')}>变卖</button>
        <button className="btn-skip shop-leave" onClick={leaveNode}>离开商铺</button>
      </div>

      {tab === 'cards' && (
      <div className="shop-section">
        <h3>蛊虫</h3>
        <div className="shop-cards">
          {stock.cards.map((c) => {
            const price = cardRankPrice(c);
            // 仙蛊唯一：已拥有（在牌组或 immortalTaken 中记录）则不可再买
            const can = player.yuanStone >= price && !(c.isImmortal && (player.deck.some((d) => d.isImmortal && d.defId === c.defId) || immortalTaken.includes(c.defId)));
            return (
              <div key={c.id} className="shop-item">
                <CardView
                  card={c}
                  disabled={!can}
                  selected={selected === `buy:${c.id}`}
                  onClick={() => pick(`buy:${c.id}`, () => {
                    if (!can) return;
                    buyCard(c);
                    setStock((s) => ({ ...s, cards: s.cards.filter((x) => x.id !== c.id) }));
                  })}
                />
                <div className="price">{price} 元石</div>
              </div>
            );
          })}
        </div>
      </div>
      )}

      {tab === 'relics' && (
      <div className="shop-section">
        <h3>至宝</h3>
        <div className="shop-relics">
          {stock.relics.map((r: Relic) => {
            const price = 50;
            const can = player.yuanStone >= price && !relicsTaken.includes(r.id);
            return (
                <RelicCard
                  key={r.id}
                  relic={r}
                  price={price}
                  disabled={!can}
                  selected={selected === `buyr:${r.id}`}
                  onClick={() => pick(`buyr:${r.id}`, () => {
                    if (!can) return;
                    buyRelic(r);
                    setStock((s) => ({ ...s, relics: s.relics.filter((x) => x.id !== r.id) }));
                  })}
                />
            );
          })}
        </div>
      </div>
      )}

      {tab === 'sell' && (
      <div className="shop-section">
        <h3>变卖蛊虫（每个商铺 可变卖一次）</h3>
        <div className="shop-sell-list">
          {player.deck.filter((c) => !c.isImmortal).map((c) => {
            const price = cardSellPrice(c);
            const canSell = !sold && player.deck.length > 1;
            return (
              <div key={c.id} className="shop-item">
                <CardView
                  card={c}
                  disabled={!canSell}
                  selected={selected === `sell:${c.id}`}
                  onClick={() => pick(`sell:${c.id}`, () => { if (!canSell) return; sellCard(c); setSold(true); })}
                />
                <div className="price sell-price">+{price} 元石</div>
              </div>
            );
          })}
        </div>
        {sold && <p className="shop-tip">本商铺已售卖，离开后可前往其他商铺。</p>}
      </div>
      )}
      {showCollection && <CollectionPanel onClose={() => setShowCollection(false)} />}
    </div>
  );
}
