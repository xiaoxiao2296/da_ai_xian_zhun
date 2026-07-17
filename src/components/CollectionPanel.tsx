import { useState, useMemo } from 'react';
import { useGame } from '../store/gameStore';
import { CARD_DEFS } from '../data/cards';
import { RELIC_DEFS } from '../data/relics';
import CardView from './Card';
import RelicCard from './RelicCard';
import { instantiateCard } from '../game/combat';
import type { Relic, Rarity } from '../game/types';

type Tab = 'gu' | 'relic';
type Filter = 'all' | string; // 'all' | school name | '通用'
type RelicFilter = 'all' | '通用' | string; // 'all' | '通用' | school name

const SCHOOLS = ['力道', '智道', '炼道', '血道', '食道', '变化道'];

// 稀有度链和颜色（与 store 内 upgradeRelic 逻辑保持一致）
const RARITY_ORDER_UP: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
const RARITY_COLOR: Record<string, string> = {
  common: '#ddd8cb', uncommon: '#5fcf6a', rare: '#5aa9ff', epic: '#c77dff', legendary: '#ffb43d',
};
const RARITY_LABEL: Record<string, string> = {
  common: '凡', uncommon: '异', rare: '珍', epic: '极', legendary: '仙',
};
const RARITY_MULTIPLIER: Record<string, number> = {
  common: 1, uncommon: 1.4, rare: 1.8, epic: 2.4, legendary: 3.2,
};

/** 模拟至宝锻造到指定稀有度的效果预览 */
function forgePreview(relic: Relic, targetRarity: Rarity): Relic {
  const multiplier = RARITY_MULTIPLIER[targetRarity] || 1;
  const preview: Relic = { ...relic, rarity: targetRarity };
  if (relic.energyBonus) preview.energyBonus = Math.round(relic.energyBonus * multiplier);
  if (relic.drawBonus) preview.drawBonus = Math.round(relic.drawBonus * multiplier);
  if (relic.hpBonus) preview.hpBonus = Math.round(relic.hpBonus * multiplier);
  if (relic.blockOnTurn) preview.blockOnTurn = Math.round(relic.blockOnTurn * multiplier);
  if (relic.healOnWin) preview.healOnWin = Math.round(relic.healOnWin * multiplier);
  if (relic.schoolDamageOnPlay) preview.schoolDamageOnPlay = Math.round(relic.schoolDamageOnPlay * multiplier);
  if (relic.schoolAttackBonus) preview.schoolAttackBonus = Math.round(relic.schoolAttackBonus * multiplier);
  if (relic.schoolDefendBonus) preview.schoolDefendBonus = Math.round(relic.schoolDefendBonus * multiplier);
  if (relic.schoolDrawBonus) preview.schoolDrawBonus = Math.round(relic.schoolDrawBonus * multiplier);
  if (relic.schoolEnergyDiscount) preview.schoolEnergyDiscount = Math.round(relic.schoolEnergyDiscount * multiplier);
  if (relic.schoolHealOnPlay) preview.schoolHealOnPlay = Math.round(relic.schoolHealOnPlay * multiplier);
  if (relic.schoolBlockOnCombo) preview.schoolBlockOnCombo = Math.round(relic.schoolBlockOnCombo * multiplier);
  preview.desc = buildPreviewDesc(preview);
  return preview;
}

function buildPreviewDesc(relic: Relic): string {
  const parts: string[] = [];
  if (relic.energyBonus) parts.push(`真元 +${relic.energyBonus}`);
  if (relic.drawBonus) parts.push(`多抽 ${relic.drawBonus} 张牌`);
  if (relic.hpBonus) parts.push(`生命上限 +${relic.hpBonus}`);
  if (relic.blockOnTurn) parts.push(`每回合 +${relic.blockOnTurn} 真气`);
  if (relic.healOnWin) parts.push(`胜利回复 ${relic.healOnWin} 点生命`);
  if (relic.schoolDamageOnPlay) parts.push(`${relic.school || ''}蛊虫打出 +${relic.schoolDamageOnPlay} 伤`);
  if (relic.schoolAttackBonus) parts.push(`${relic.school || ''}蛊虫伤害 +${relic.schoolAttackBonus}%`);
  if (relic.schoolDefendBonus) parts.push(`${relic.school || ''}蛊虫护盾 +${relic.schoolDefendBonus}%`);
  if (relic.schoolDrawBonus) parts.push(`${relic.school || ''}蛊虫打出抽 ${relic.schoolDrawBonus} 张`);
  if (relic.schoolEnergyDiscount) parts.push(`${relic.school || ''}蛊虫真元 -${relic.schoolEnergyDiscount}`);
  if (relic.schoolHealOnPlay) parts.push(`${relic.school || ''}蛊虫打出回复 ${relic.schoolHealOnPlay} 血`);
  if (relic.schoolBlockOnCombo) parts.push(`${relic.school || ''}杀招联动 +${relic.schoolBlockOnCombo} 真气`);
  const triggerMap: Record<string, string> = { combatStart: '每场战斗首回合', turnStart: '每回合开始时', passive: '常驻' };
  const trigger = triggerMap[relic.trigger] || '';
  return parts.length ? `${trigger ? trigger + '，' : ''}${parts.join('，')}。` : relic.desc;
}

/** 获取至宝可锻造到的所有稀有度等级（从当前 rarity 到 maxRarity） */
function getForgeTiers(relic: Relic): Rarity[] {
  if (!relic.maxRarity) return [];
  const startIdx = RARITY_ORDER_UP.indexOf(relic.rarity);
  const endIdx = RARITY_ORDER_UP.indexOf(relic.maxRarity);
  if (startIdx < 0 || endIdx < 0 || startIdx >= endIdx) return [];
  return RARITY_ORDER_UP.slice(startIdx + 1, endIdx + 1);
}

export default function CollectionPanel({ onClose }: { onClose: () => void }) {
  const { player } = useGame();
  const [tab, setTab] = useState<Tab>('gu');
  const [filter, setFilter] = useState<Filter>('all');
  const [relicFilter, setRelicFilter] = useState<RelicFilter>('all');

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
  const RARITY_ORDER = ['legendary', 'epic', 'rare', 'uncommon', 'common'];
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

        <div className="collection-body">
          {tab === 'gu' ? (
            <>
              <div className="compendium-group">
                <div className="group-title owned-title">已拥有（{guOwned.length}）</div>
                {guOwned.length ? (
                  <div className="compendium-grid">
                    {guOwned.map((card) => {
                      const count = ownedDefCount[card.defId] || 0;
                      return (
                        <div key={card.defId} className="comp-card comp-owned">
                          <CardView card={card} />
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
                    {guMissing.map((card) => (
                      <div key={card.defId} className="comp-card comp-missing">
                        <CardView card={card} />
                        <div className="comp-badge">✗ 未获得</div>
                      </div>
                    ))}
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
                      <div key={relic.id} className="comp-card comp-owned">
                        <RelicCard relic={relic} />
                        <div className="comp-badge">✓ 已获得</div>
                        {renderForgeTiers(relic)}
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
                      <div key={relic.id} className="comp-card comp-missing">
                        <RelicCard relic={relic} />
                        <div className="comp-badge">✗ 未获得</div>
                        {renderForgeTiers(relic)}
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

/** 渲染至宝的进阶效果预览链 */
function renderForgeTiers(relic: Relic) {
  const tiers = getForgeTiers(relic);
  if (tiers.length === 0) return null;
  return (
    <div className="forge-tier-list">
      <div className="forge-tier-label">锻造进阶</div>
      {tiers.map((r) => {
        const preview = forgePreview(relic, r);
        const color = RARITY_COLOR[r] || '#ccc';
        return (
          <div key={r} className="forge-tier-item" style={{ borderColor: color }}>
            <span
              className="forge-tier-rarity"
              style={{ background: color, color: '#1a1426' }}
            >
              {RARITY_LABEL[r]}
            </span>
            <span className="forge-tier-desc">{preview.desc}</span>
          </div>
        );
      })}
    </div>
  );
}
