import { useState, useMemo, useRef } from 'react';
import { useGame } from '../store/gameStore';
import { CARD_DEFS } from '../data/cards';
import { RELIC_DEFS } from '../data/relics';
import CardView from './Card';
import RelicCard from './RelicCard';
import { instantiateCard } from '../game/combat';
import { useDragScroll } from '../hooks/useDragScroll';
import type { Relic } from '../game/types';

type Tab = 'gu' | 'relic';
type Filter = 'all' | string; // 'all' | school name | '通用'
type RelicFilter = 'all' | '通用' | string; // 'all' | '通用' | school name

const SCHOOLS = ['力道', '智道', '炼道', '血道', '食道', '变化道'];

export default function CollectionPanel({ onClose }: { onClose: () => void }) {
  const { player } = useGame();
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('gu');
  const [filter, setFilter] = useState<Filter>('all');
  const [relicFilter, setRelicFilter] = useState<RelicFilter>('all');
  const bodyRef = useRef<HTMLDivElement>(null);
  useDragScroll(bodyRef);

  // 玩家已拥有的蛊虫 defId → 数量
  const ownedDefCount = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of player.deck) map[c.defId] = (map[c.defId] || 0) + 1;
    return map;
  }, [player.deck]);
  // 玩家已获得的至宝 id 集合
  const ownedRelicIds = useMemo(() => new Set(player.relics.map((r) => r.id)), [player.relics]);

  // 所有蛊虫 Card 实例（按流派分组排序）
  const allCards = useMemo(() => {
    const instances = Object.values(CARD_DEFS).map((def) => instantiateCard(def.defId));
    instances.sort((a, b) => a.school.localeCompare(b.school) || a.rank - b.rank);
    return instances;
  }, []);

  // 按流派筛选
  const filteredCards = useMemo(() => {
    if (filter === 'all') return allCards;
    return allCards.filter((c) => c.school === filter);
  }, [allCards, filter]);

  // 已拥有 / 未获得 分组
  const guOwned = useMemo(
    () => filteredCards.filter((c) => (ownedDefCount[c.defId] || 0) > 0),
    [filteredCards, ownedDefCount],
  );
  const guMissing = useMemo(
    () => filteredCards.filter((c) => !(ownedDefCount[c.defId] || 0)),
    [filteredCards, ownedDefCount],
  );

  // 所有至宝（按稀有度从高到低排序）
  const RARITY_ORDER = ['legendary', 'epic', 'rare'];
  const allRelics = useMemo(() => {
    const list = Object.values(RELIC_DEFS);
    list.sort((a, b) => RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity));
    return list;
  }, []);

  // 按分类筛选至宝
  const filteredRelics = useMemo(() => {
    if (relicFilter === 'all') return allRelics;
    if (relicFilter === '通用') return allRelics.filter((r) => r.category === '通用');
    return allRelics.filter((r) => r.school === relicFilter);
  }, [allRelics, relicFilter]);

  const relicOwned = useMemo(
    () => filteredRelics.filter((r) => ownedRelicIds.has(r.id)),
    [filteredRelics, ownedRelicIds],
  );
  const relicMissing = useMemo(
    () => filteredRelics.filter((r) => !ownedRelicIds.has(r.id)),
    [filteredRelics, ownedRelicIds],
  );

  // 至宝各分类计数
  const relicCategoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    map['通用'] = allRelics.filter((r) => r.category === '通用').length;
    for (const s of SCHOOLS) {
      map[s] = allRelics.filter((r) => r.school === s).length;
    }
    return map;
  }, [allRelics]);

  // 流派下的拥有种类数
  const totalOwnedKinds = useMemo(() => Object.keys(ownedDefCount).length, [ownedDefCount]);
  const schoolCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of SCHOOLS) map[s] = 0;
    for (const c of allCards) {
      if (ownedDefCount[c.defId]) map[c.school] = (map[c.school] || 0) + 1;
    }
    return map;
  }, [allCards, ownedDefCount]);

  return (
    <div className="collection-overlay" onClick={onClose}>
      <div className="collection-modal compendium-modal" onClick={(e) => e.stopPropagation()}>
        <div className="collection-head">
          <div className="collection-tabs">
            <button
              className={`col-tab ${tab === 'gu' ? 'active' : ''}`}
              onClick={() => { setTab('gu'); setFilter('all'); }}
            >
              蛊虫图鉴（{totalOwnedKinds}/{allCards.length}）
            </button>
            <button
              className={`col-tab ${tab === 'relic' ? 'active' : ''}`}
              onClick={() => { setTab('relic'); }}
            >
              至宝图鉴（{ownedRelicIds.size}/{allRelics.length}）
            </button>
          </div>
          <button className="collection-close" onClick={onClose}>✕</button>
        </div>

        {/* 流派筛选栏（仅蛊虫 Tab） */}
        {tab === 'gu' && (
          <div className="compendium-filters">
            <button
              className={`comp-filter ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              全部（{allCards.length}）
            </button>
            {SCHOOLS.map((s) => (
              <button
                key={s}
                className={`comp-filter ${filter === s ? 'active' : ''}`}
                onClick={() => setFilter(s)}
              >
                {s}（{schoolCounts[s] || 0}）
              </button>
            ))}
          </div>
        )}

        {/* 至宝分类筛选栏（仅至宝 Tab） */}
        {tab === 'relic' && (
          <div className="compendium-filters">
            <button
              className={`comp-filter ${relicFilter === 'all' ? 'active' : ''}`}
              onClick={() => setRelicFilter('all')}
            >
              全部（{allRelics.length}）
            </button>
            <button
              className={`comp-filter ${relicFilter === '通用' ? 'active' : ''}`}
              onClick={() => setRelicFilter('通用')}
            >
              通用（{relicCategoryCounts['通用'] || 0}）
            </button>
            {SCHOOLS.map((s) => (
              <button
                key={s}
                className={`comp-filter ${relicFilter === s ? 'active' : ''}`}
                onClick={() => setRelicFilter(s)}
              >
                {s}（{relicCategoryCounts[s] || 0}）
              </button>
            ))}
          </div>
        )}

        <div className="collection-body" ref={bodyRef}>
          {tab === 'gu' ? (
            <>
              <div className="compendium-group">
                <div className="group-title owned-title">已拥有（{guOwned.length}）</div>
                {guOwned.length ? (
                  <div className="compendium-grid">
                    {guOwned.map((card) => {
                      const count = ownedDefCount[card.defId] || 0;
                      const hasUpg = !!CARD_DEFS[card.defId]?.upgrade;
                      return (
                        <div
                          key={card.defId}
                          className="comp-card comp-owned"
                          onMouseEnter={() => setHoverId(card.defId)}
                          onMouseLeave={() => setHoverId(null)}
                        >
                          {hoverId === card.defId ? (
                            <div className="comp-upgraded">
                              <CardView card={instantiateCard(card.defId, true)} />
                              <div className="comp-badge comp-upg-badge">
                                {hasUpg ? '★ 强化后' : '（无强化）'}
                              </div>
                            </div>
                          ) : (
                            <CardView card={card} />
                          )}
                          <div className="comp-badge">{`✓ 已拥有 ×${count}`}</div>
                        </div>
                      );
                    })}
                  </div>
                ) : <div className="collection-empty">暂无已拥有蛊虫</div>}
              </div>
              <div className="compendium-group">
                <div className="group-title missing-title">未获得（{guMissing.length}）</div>
                {guMissing.length ? (
                  <div className="compendium-grid">
                    {guMissing.map((card) => {
                      const hasUpg = !!CARD_DEFS[card.defId]?.upgrade;
                      return (
                        <div
                          key={card.defId}
                          className="comp-card comp-missing"
                          onMouseEnter={() => setHoverId(card.defId)}
                          onMouseLeave={() => setHoverId(null)}
                        >
                          {hoverId === card.defId ? (
                            <div className="comp-upgraded">
                              <CardView card={instantiateCard(card.defId, true)} />
                              <div className="comp-badge comp-upg-badge">
                                {hasUpg ? '★ 强化后' : '（无强化）'}
                              </div>
                            </div>
                          ) : (
                            <CardView card={card} />
                          )}
                          <div className="comp-badge">✗ 未获得</div>
                        </div>
                      );
                    })}
                  </div>
                ) : <div className="collection-empty">已收集全部蛊虫</div>}
              </div>
            </>
          ) : (
            <>
              {/* 已获得至宝 */}
              <div className="compendium-group">
                <div className="group-title owned-title">已获得（{relicOwned.length}）</div>
                {relicOwned.length ? (
                  <div className="compendium-grid comp-relics">
                    {relicOwned.map((relic) => (
                      <div
                        key={relic.id}
                        className="comp-card comp-owned"
                        onMouseEnter={() => setHoverId(relic.id)}
                        onMouseLeave={() => setHoverId(null)}
                      >
                        <RelicCard relic={relic} />
                        <div className="comp-badge">✓ 已获得</div>
                      </div>
                    ))}
                  </div>
                ) : <div className="collection-empty">暂无已获得至宝</div>}
              </div>
              {/* 未获得至宝 */}
              <div className="compendium-group">
                <div className="group-title missing-title">未获得（{relicMissing.length}）</div>
                {relicMissing.length ? (
                  <div className="compendium-grid comp-relics">
                    {relicMissing.map((relic) => (
                      <div
                        key={relic.id}
                        className="comp-card comp-missing"
                        onMouseEnter={() => setHoverId(relic.id)}
                        onMouseLeave={() => setHoverId(null)}
                      >
                        <RelicCard relic={relic} />
                        <div className="comp-badge">✗ 未获得</div>
                      </div>
                    ))}
                  </div>
                ) : <div className="collection-empty">已收集全部至宝</div>}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
