import { useState, useRef, useEffect } from 'react';
import { useGame } from '../store/gameStore';
import { currentIntent } from '../game/combat';
import CardView from '../components/Card';
import RelicCard from '../components/RelicCard';
import PlayerPortrait from '../components/PlayerPortrait';
import EnemyPortrait from '../components/EnemyPortrait';
import CollectionPanel from '../components/CollectionPanel';
import type { Card } from '../game/types';

type Modal =
  | { kind: 'relics' }
  | { kind: 'pile'; title: string; cards: Card[] }
  | null;

export default function BattleScene() {
  const { combat, playHandCard, endCombatTurn, player } = useGame();
  const [modal, setModal] = useState<Modal>(null);
  const [showCollection, setShowCollection] = useState(false);
  const [pHit, setpHit] = useState(0);
  const [eHit, setEHit] = useState(0);
  const prevP = useRef(combat?.player.hp);
  const prevE = useRef(combat?.enemy.hp);
  useEffect(() => {
    if (combat) {
      if (prevP.current !== undefined && combat.player.hp < prevP.current) setpHit((n) => n + 1);
      if (prevE.current !== undefined && combat.enemy.hp < prevE.current) setEHit((n) => n + 1);
      prevP.current = combat.player.hp;
      prevE.current = combat.enemy.hp;
    }
  }, [combat?.player.hp, combat?.enemy.hp]);
  if (!combat) return null;

  const intent = currentIntent(combat.enemy);
  // 虚弱状态下敌人攻击/蓄力实际伤害降低 25%，更新意图描述数值
  const weak = combat.enemy.debuffs?.weak;
  const intentDisplay = (() => {
    if (weak && (intent.type === 'attack' || intent.type === 'charge')) {
      const raw = intent.value || 0;
      const reduced = Math.round(raw * 0.75);
      return { ...intent, desc: intent.desc.replace(String(raw), String(reduced)) };
    }
    return intent;
  })();

  // 所有手牌均无法打出（真元不足 / 未达打出门槛）时，结束回合按钮才流光提示
  const isUnplayable = (c: typeof combat.hand[number]) =>
    c.cost > combat.player.energy ||
    (c.playCondition != null && combat.player.hp > combat.player.maxHp * c.playCondition.hpPercentBelow);
  const allUnplayable = combat.hand.length > 0 && combat.hand.every(isUnplayable);

  return (
      <div className="scene battle-scene">
      <div className="map-header">
        <div>
          <h2 className="scene-title">战斗</h2>
        </div>
        <div className="player-mini">
          生命 {player.hp}/{player.maxHp} ｜ 元石 {player.yuanStone} ｜ 牌组 {player.deck.length} ｜ 至宝 {player.relics.length}
          <button className="btn-collection" onClick={() => setShowCollection(true)}>查看蛊虫/至宝</button>
        </div>
      </div>
      <div className="battle-top">
        <div className="combatant player-combatant">
          <PlayerPortrait hit={pHit > 0} />
          <div className="player-panel" key={`p${combat.player.hp}`}>
            <div className="hp-bar">
              <span>你</span>
              <div className="bar"><div className="bar-fill hp" style={{ width: `${(combat.player.hp / combat.player.maxHp) * 100}%` }} /></div>
              <span>{combat.player.hp}/{combat.player.maxHp}</span>
            </div>
            <div className="stats">
              <span className="energy energy-flow">真元 {combat.player.energy}</span>
              {combat.player.block > 0 && <span className="block block-pulse">真气 {combat.player.block}</span>}
              {combat.player.attackBuff !== 0 && <span className="buff">攻击 {combat.player.attackBuff > 0 ? '+' : ''}{combat.player.attackBuff}</span>}
              {combat.player.attackPower ? <span className="buff buff-power">攻击（本场） +{combat.player.attackPower}</span> : null}
              {combat.player.debuffs?.poison ? <span className="poison">中毒 {combat.player.debuffs.poison}</span> : null}
              {combat.player.debuffs?.attackDown ? <span className="atk-down">攻击 -{combat.player.debuffs.attackDown}</span> : null}
              {combat.noDraw ? <span className="no-draw">本回合禁抽</span> : null}
            </div>
            <div className="relics">
              {player.relics.length === 0 && <span className="relic-empty">无至宝</span>}
              {player.relics.map((r) => (
                <button key={r.id} className="relic-chip" title="点击查看全部至宝" onClick={() => setModal({ kind: 'relics' })}>
                  {r.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="combatant enemy-combatant">
          <div className="enemy-panel" key={`e${combat.enemy.hp}`}>
            <div className={`enemy-name ${combat.enemy.isBoss ? 'boss' : ''} ${combat.enemy.isElite ? 'elite' : ''}`}>
              {combat.enemy.name}
              {combat.enemy.isBoss && ' 👑'}
              {combat.enemy.isElite && ' 💀'}
            </div>
            <div className="hp-bar">
              <div className="bar"><div className="bar-fill enemy-hp" style={{ width: `${(combat.enemy.hp / combat.enemy.maxHp) * 100}%` }} /></div>
              <span>{combat.enemy.hp}/{combat.enemy.maxHp}</span>
            </div>
            <div className="enemy-stats">
              {combat.enemy.block > 0 && <span className="block block-pulse">真气 {combat.enemy.block}</span>}
              {combat.enemy.debuffs?.poison ? <span className="poison">中毒 {combat.enemy.debuffs.poison}</span> : null}
              {combat.enemy.debuffs?.weak ? <span className="weak">虚弱 {combat.enemy.debuffs.weak}</span> : null}
              {combat.enemy.debuffs?.vulnerable ? <span className="vulnerable">易伤 {combat.enemy.debuffs.vulnerable}</span> : null}
            </div>
            <div className="intent" title="敌人下回合意图">
              {combat.enemy.charged && <span className="intent-charge">⚡蓄力中</span>}
              意图：{intentDisplay.desc}
            </div>
          </div>
          <EnemyPortrait enemy={combat.enemy} hit={eHit > 0} />
        </div>
      </div>

      <div className="hand">
        <div className="hand-count">{combat.hand.length}/10</div>
        {combat.hand.map((card, i) => (
          <div className="hand-slot" key={card.id} style={{ animationDelay: `${i * 0.06}s` }}>
            <CardView
              card={card}
              disabled={card.cost > combat.player.energy || (card.playCondition != null && combat.player.hp > combat.player.maxHp * card.playCondition.hpPercentBelow)}
              onClick={() => playHandCard(i)}
            />
          </div>
        ))}
      </div>

      <div className="battle-bottom">
        <div className="pile-info">
          <button className="pile-btn" onClick={() => setModal({ kind: 'pile', title: '抽牌堆', cards: combat.drawPile })}>抽牌堆 {combat.drawPile.length}</button>
          <span className="pile-sep">｜</span>
          <button className="pile-btn" onClick={() => setModal({ kind: 'pile', title: '弃牌堆', cards: combat.discardPile })}>弃牌堆 {combat.discardPile.length}</button>
          <span className="pile-sep">｜</span>
          <button className="pile-btn pile-exhaust" onClick={() => setModal({ kind: 'pile', title: '消耗堆', cards: combat.exhaustPile })}>消耗 {combat.exhaustPile.length}</button>
        </div>
        <button className={`btn-end${allUnplayable ? ' glow' : ''}`} onClick={endCombatTurn} disabled={combat.over}>结束回合</button>
      </div>

      {modal && (
        <div className="collection-overlay" onClick={() => setModal(null)}>
          <div className="collection-modal battle-modal" onClick={(e) => e.stopPropagation()}>
            <div className="collection-head">
              <div className="collection-title">
                {modal.kind === 'relics' ? `至宝（${player.relics.length}）` : modal.kind === 'pile' ? modal.title : ''}
              </div>
              <button className="collection-close" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="collection-body">
              {modal.kind === 'relics' && (
                player.relics.length ? (
                  <div className="collection-relics">
                    {player.relics.map((r) => <RelicCard key={r.id} relic={r} />)}
                  </div>
                ) : (
                  <div className="collection-empty">未得任何至宝</div>
                )
              )}
              {modal.kind === 'pile' && (
                modal.cards.length ? (
                  <div className="collection-cards">
                    {modal.cards.map((c) => <CardView key={c.id} card={c} />)}
                  </div>
                ) : (
                  <div className="collection-empty">空空如也</div>
                )
              )}
            </div>
          </div>
        </div>
      )}
      {showCollection && <CollectionPanel onClose={() => setShowCollection(false)} />}
    </div>
  );
}
