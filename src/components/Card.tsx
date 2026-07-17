import React from 'react';
import type { Card } from '../game/types';
import { useGame } from '../store/gameStore';

// 卡面图片映射：art 文件名 -> 资源 URL（Vite 在构建期解析）
const ART_MAP: Record<string, string> = {
  'aijiangcv.png': new URL('../assets/aijiangcv.png', import.meta.url).href,
  'boyixi_2.png': new URL('../assets/boyixi_2.png', import.meta.url).href,
  '春秋蝉.png': new URL('../assets/春秋蝉.png', import.meta.url).href,
};

const RARITY_COLOR: Record<string, string> = {
  common: '#ddd8cb',
  uncommon: '#5fcf6a',
  rare: '#5aa9ff',
  epic: '#c77dff',
  legendary: '#ffb43d',
};

const SCHOOL_ICON: Record<string, string> = {
  力道: '⚔', 智道: '☯', 炼道: '🔥', 血道: '🩸', 食道: '🍚', 变化道: '🌀',
};

// 六流派对应水墨印章配色
const SCHOOL_SEAL: Record<string, string> = {
  力道: '#b5482f', 智道: '#2f6db5', 炼道: '#c8772f',
  血道: '#a02b2b', 食道: '#5b8c3a', 变化道: '#6a4fb5',
};

// 卡牌大类中文标注（攻蛊/术蛊/势蛊/蚀蛊）
const CARD_TYPE_LABEL: Record<string, string> = {
  attack: '攻', skill: '术', power: '势', status: '蚀',
};

// 将描述中的关键词替换为带颜色的 span
function highlightDesc(desc: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  // 匹配顺序：回 X 血 > 真气/护盾/中毒/虚弱/易伤 + 数字 > 真元 > 数字+伤 > 生命阈值 > 扣血/掉血
  const regex = /(回) ?(\d+) ?(血)|(\d+) ?(真气|护盾)|(真气|护盾|中毒|虚弱|易伤) ?(\d+)|(真元) ?([+-] ?\d+)|([+]?\d+) ?(点伤|点|伤)|(生命) ?< ?(\d+)%|(扣血|掉血)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(desc)) !== null) {
    if (match.index > last) parts.push(desc.slice(last, match.index));

    if (match[1]) {
      // "回 12 血" → 治疗数值用 desc-heal
      parts.push(<span key={match.index} className="desc-heal">{match[0]}</span>);
    } else if (match[4]) {
      // "5 真气" 或 "14 护盾" → 数字+词都标蓝
      parts.push(<span key={match.index} className="desc-block">{match[4]} {match[5]}</span>);
    } else if (match[6]) {
      // 真气/护盾/中毒/虚弱/易伤 后跟数字
      const word = match[6];
      const num = match[7];
      let cls = 'desc-block';
      if (word === '中毒') cls = 'desc-poison';
      else if (word === '虚弱') cls = 'desc-weak';
      else if (word === '易伤') cls = 'desc-vuln';
      parts.push(<span key={match.index} className={cls}>{word} {num}</span>);
    } else if (match[8]) {
      // 真元 ±数字：青色
      const num = match[9].replace(/\s/g, '');
      parts.push(<span key={match.index} className="desc-energy">{match[8]} {num}</span>);
    } else if (match[10]) {
      // 数字 + 伤：红色
      parts.push(<span key={match.index} className="desc-dmg">{match[10]} {match[11]}</span>);
    } else if (match[12]) {
      // "生命 < X%" → 阈值用 desc-hp
      parts.push(<span key={match.index} className="desc-hp">{match[12]} {'<'} {match[13]}%</span>);
    } else if (match[14]) {
      // "扣血" / "掉血" → 生命流失用 desc-hp
      parts.push(<span key={match.index} className="desc-hp">{match[14]}</span>);
    }
    last = match.index + match[0].length;
  }
  if (last < desc.length) parts.push(desc.slice(last));
  return parts.length ? parts : desc;
}

export default function CardView({
  card,
  onClick,
  disabled,
  selected,
}: {
  card: Card;
  onClick?: () => void;
  disabled?: boolean;
  selected?: boolean;
}) {
  const color = RARITY_COLOR[card.rarity] || '#ccc';
  const immortal = card.isImmortal;
  const seal = SCHOOL_SEAL[card.school] || '#b5482f';
  const artUrl = card.art ? ART_MAP[card.art] : undefined;
  const typeLabel = CARD_TYPE_LABEL[card.cardType || ''] || (card.effects.some((e) => e.type === 'attack') ? '攻' : '术');
  const exhaust = card.exhaust;
  const retain = card.retain;
  // 计算绝境阈值的具体血量值（随最大生命变化）
  const player = useGame((s) => s.player);
  const hpThreshold = card.playCondition ? Math.floor(player.maxHp * card.playCondition.hpPercentBelow) : null;
  const descText = hpThreshold != null ? card.desc.replace('{{HP}}', String(hpThreshold)) : card.desc;
  return (
    <div
      className={`card ink-card ${disabled ? 'card-disabled' : ''} ${selected ? 'card-selected' : ''} ${immortal ? 'card-immortal' : ''} ${exhaust ? 'card-exhaust' : ''} ${retain ? 'card-retain' : ''}`}
      style={{ borderColor: color, boxShadow: `0 0 10px ${color}55` }}
      onClick={onClick}
    >
      {/* 宣纸纹理与水墨晕染层 */}
      <div className="ink-wash" aria-hidden />
      <div className="card-top">
        <span className="card-cost">
          真元{' '}
          {card.baseCost != null && card.baseCost !== card.cost && (
            <span className="card-cost-old">{card.baseCost}</span>
          )}
          <span className={card.baseCost != null && card.baseCost !== card.cost ? 'card-cost-new' : ''}>{card.cost}</span>
        </span>
        <span className="card-type-tag">{typeLabel}</span>
        {immortal
          ? <span className="card-immortal-tag">仙蛊·{card.rank}转</span>
          : <span className="card-rank">{card.rank}转</span>}
      </div>
      {/* 卡面立绘区：统一 16:9 占位，有图出图、无图出章 */}
      <div className="card-art">
        {artUrl ? (
          <img src={artUrl} alt={card.name} draggable={false} />
        ) : (
          <div className="card-seal" style={{ background: seal }}>{SCHOOL_ICON[card.school] || '✿'}</div>
        )}
      </div>
      <div className="card-name-row">
        <span className="card-name-tag card-retain-tag">{retain ? '保留' : ''}</span>
        <span className="card-name" style={{ color }}>{card.name}</span>
        <span className="card-name-tag card-exhaust-tag">{exhaust ? '消耗' : ''}</span>
      </div>
      <div className="card-school">{card.school}</div>
      <div className="card-desc">{highlightDesc(descText)}</div>
      {card.upgraded && <div className="card-up">已强化</div>}
    </div>
  );
}
