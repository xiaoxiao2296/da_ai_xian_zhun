import { useState } from 'react';
import { useGame } from '../store/gameStore';
import type { Perk } from '../game/types';
import { describeKillerMove } from '../game/combat';
import CollectionPanel from '../components/CollectionPanel';
import LevelBadge from '../components/LevelBadge';
import { useConfirmClick } from './useConfirmClick';

function perkKind(p: Perk): string {
  switch (p.effect.kind) {
    case 'maxHp': return '肉身';
    case 'energy': return '真元';
    case 'power': return '力道';
    case 'block': return '护身';
    case 'draw': return '灵思';
    case 'healOnWin': return '生机';
    case 'killmove': return `杀招·${p.effect.school}`;
  }
}

export default function LevelUpScene() {
  const { player, levelUpChoices, chooseLevelUp, skipLevelUp, setShowSettings } = useGame();
  const [showCollection, setShowCollection] = useState(false);
  const { selected, pick, handleBackgroundClick } = useConfirmClick();

  return (
    <div className="scene levelup-scene" onClick={handleBackgroundClick}>
      <div className="map-header">
        <div>
          <h2 className="scene-title">突破 · 晋升 {player.level} 转</h2>
        </div>
        <div className="player-mini">
          生命 {player.hp}/{player.maxHp} ｜ 元石 {player.yuanStone} ｜ 蛊虫 {player.deck.length} ｜ 至宝 {player.relics.length}
          <LevelBadge />
          <button className="btn-collection" onClick={() => setShowCollection(true)}>查看蛊虫/至宝</button>
          <button className="btn-collection" onClick={() => setShowSettings(true)}>⚙ 设置</button>
        </div>
      </div>

      <p className="rest-tip">天地灵机灌体，择一道突破以增战力</p>

      <div className="levelup-cards">
        {levelUpChoices.map((opt) => {
          if (opt.kind === 'perk') {
            const perk = opt.perk;
            const isSelected = selected === perk.id;
            return (
              <button
                key={perk.id}
                className={`perk-card perk-${perk.effect.kind}${isSelected ? ' card-selected' : ''}`}
                onClick={(e) => { e.stopPropagation(); pick(perk.id, () => chooseLevelUp(perk.id)); }}
              >
                <span className="perk-kind">{perkKind(perk)}</span>
                <span className="perk-name">{perk.name}</span>
                <span className="perk-desc">{perk.desc}</span>
              </button>
            );
          }
          const move = opt.move;
          const isSelected = selected === move.id;
          return (
            <button
              key={move.id}
              className={`perk-card perk-killer${isSelected ? ' card-selected' : ''}`}
              onClick={(e) => { e.stopPropagation(); pick(move.id, () => chooseLevelUp(move.id)); }}
            >
              <span className="perk-kind">仙道杀招</span>
              <span className="perk-name">{move.name}</span>
              <span className="perk-desc">{describeKillerMove(move, player.level)}</span>
              <span className="perk-cost">仙元 {move.cost} ｜ 每场充能 {move.charges}{move.chg6 ? '(转数≥6 +1)' : ''}</span>
            </button>
          );
        })}
      </div>

      <div className="levelup-footer">
        <button className="btn-skip" onClick={() => skipLevelUp()}>跳过</button>
      </div>

      {showCollection && <CollectionPanel onClose={() => setShowCollection(false)} />}
    </div>
  );
}
