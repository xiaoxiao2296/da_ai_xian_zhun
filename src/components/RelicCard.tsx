import type { Relic } from '../game/types';

const TRIGGER_ICON: Record<string, string> = {
  combatStart: '⚡',
  turnStart: '🌅',
  passive: '🔆',
};
const TRIGGER_LABEL: Record<string, string> = {
  combatStart: '战斗开始',
  turnStart: '回合开始',
  passive: '常驻',
};

const RARITY_COLOR: Record<string, string> = {
  common: '#ddd8cb',
  uncommon: '#5fcf6a',
  rare: '#5aa9ff',
  epic: '#c77dff',
  legendary: '#ffb43d',
};

const RARITY_LABEL: Record<string, string> = {
  common: '凡',
  uncommon: '异',
  rare: '珍',
  epic: '极',
  legendary: '仙',
};

const SCHOOL_COLOR: Record<string, string> = {
  '力道': '#e85d3a',
  '智道': '#5aa9ff',
  '炼道': '#c77dff',
  '血道': '#e84057',
  '食道': '#5fcf6a',
  '变化道': '#ffb43d',
};

export default function RelicCard({
  relic,
  price,
  disabled,
  onClick,
}: {
  relic: Relic;
  price?: number;
  disabled?: boolean;
  onClick?: () => void;
}) {
  const color = RARITY_COLOR[relic.rarity] || '#ddd8cb';
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      className={`relic-card relic-full ${disabled ? 'relic-disabled' : ''}`}
      onClick={onClick}
      disabled={disabled as never}
      type={onClick ? 'button' : undefined}
      style={{ borderColor: color, boxShadow: `0 0 8px ${color}44` }}
    >
      <div className="relic-card-head">
        <span className="relic-icon">{TRIGGER_ICON[relic.trigger] || '🔆'}</span>
        <span className="relic-name" style={{ color }}>{relic.name}</span>
        <span
          className="relic-rarity-tag"
          style={{ background: color, color: '#1a1426' }}
        >
          {RARITY_LABEL[relic.rarity] || relic.rarity}
        </span>
        {relic.isImmortal && <span className="relic-immortal">仙蛊</span>}
        {relic.category === '流派专属' && relic.school && (
          <span className="relic-school-tag" style={{ background: SCHOOL_COLOR[relic.school] || '#666', color: '#1a1426' }}>{relic.school}</span>
        )}
        <span className="relic-trigger">{TRIGGER_LABEL[relic.trigger] || ''}</span>
      </div>
      <p className="relic-desc">{relic.desc}</p>
      {typeof price === 'number' && <div className="price">{price} 元石</div>}
    </Wrapper>
  );
}
