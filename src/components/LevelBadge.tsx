import { useGame } from '../store/gameStore';
import { MAX_LEVEL, expToNext } from '../game/leveling';
import { PERK_DEFS } from '../data/perks';

export default function LevelBadge() {
  const player = useGame((s) => s.player);
  const level = player.level;
  const exp = player.exp;
  const need = expToNext(level);
  const max = level >= MAX_LEVEL;
  const pct = max ? 100 : Math.min(100, Math.round((exp / need) * 100));
  const perkNames = player.perks
    .map((id) => PERK_DEFS[id]?.name)
    .filter(Boolean) as string[];

  return (
    <div
      className="level-badge"
      title={perkNames.length ? `已获突破：${perkNames.join('、')}` : '尚无突破'}
    >
      <div className="level-num">{max ? `${level}转·圆满` : `${level}转`}</div>
      <div className="level-exp">
        <div className="level-exp-bar">
          <div className="level-exp-fill" style={{ width: `${pct}%` }} />
        </div>
        <span className="level-exp-text">{max ? '已臻巅峰' : `经验 ${exp}/${need}`}</span>
      </div>
    </div>
  );
}
