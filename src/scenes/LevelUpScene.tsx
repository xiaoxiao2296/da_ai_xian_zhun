import { useState } from 'react';
import { useGame } from '../store/gameStore';
import type { Perk } from '../game/types';
import { describeKillerMove } from '../game/combat';
import CollectionPanel from '../components/CollectionPanel';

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
  const { player, levelUpChoices, chooseLevelUp, setShowSettings } = useGame();
  const [showCollection, setShowCollection] = useState(false);

  return (
    <div className="scene levelup-scene">
      <div className="map-header">
        <div className="levelup-head">
          <h2 className="scene-title">突破 · 晋升 {player.level} 转</h2>
          <span className="levelup-sub">天地灵机灌体，择一道突破以增战力（含仙道杀招）</span>
        </div>
        <div className="player-mini">
          生命 {player.hp}/{player.maxHp} ｜ 元石 {player.yuanStone}
          <button className="btn-collection" onClick={() => setShowCollection(true)}>查看突破</button>
          <button className="btn-collection" onClick={() => setShowSettings(true)}>⚙ 设置</button>
        </div>
      </div>

      <div className="levelup-cards">
        {levelUpChoices.map((opt) => {
          if (opt.kind === 'perk') {
            const perk = opt.perk;
            return (
              <button
                key={perk.id}
                className={`perk-card perk-${perk.effect.kind}`}
                onClick={() => chooseLevelUp(perk.id)}
              >
                <span className="perk-kind">{perkKind(perk)}</span>
                <span className="perk-name">{perk.name}</span>
                <span className="perk-desc">{perk.desc}</span>
              </button>
            );
          }
          const move = opt.move;
          return (
            <button
              key={move.id}
              className="perk-card perk-killer"
              onClick={() => chooseLevelUp(move.id)}
            >
              <span className="perk-kind">仙道杀招</span>
              <span className="perk-name">{move.name}</span>
              <span className="perk-desc">{describeKillerMove(move, player.level)}</span>
              <span className="perk-cost">仙元 {move.cost} ｜ 每场充能 {move.charges}{move.chg6 ? '(转数≥6 +1)' : ''}</span>
            </button>
          );
        })}
      </div>

      {showCollection && <CollectionPanel onClose={() => setShowCollection(false)} />}
    </div>
  );
}
