import React from 'react';
import type { Card } from '../game/types';
import { rankSurcharge } from '../game/combat';
import { useGame } from '../store/gameStore';
import { assetUrl } from '../utils/assetUrl';

// 卡面图片映射：art 文件名 -> 资源 URL（静态文件，统一放在 public/cards/ 下）
const ART_MAP: Record<string, string> = {
  'aijiangcv.png': assetUrl('cards/aijiangcv.png'),
  'boyixi_2.png': assetUrl('cards/boyixi_2.png'),
  '春秋蝉.webp': assetUrl('cards/春秋蝉.webp'),
  '定仙游.webp': assetUrl('cards/定仙游.webp'),
  // 力道蛊虫
  '大力真武蛊.webp': assetUrl('cards/大力真武蛊.webp'),
  '惯力蛊.webp': assetUrl('cards/惯力蛊.webp'),
  '横冲蛊.webp': assetUrl('cards/横冲蛊.webp'),
  '金罡蛊.webp': assetUrl('cards/金罡蛊.webp'),
  '苦力蛊.webp': assetUrl('cards/苦力蛊.webp'),
  '力气蛊.webp': assetUrl('cards/力气蛊.webp'),
  '全力以赴蛊.webp': assetUrl('cards/全力以赴蛊.webp'),
  '铜皮蛊.webp': assetUrl('cards/铜皮蛊.webp'),
  '硬气蛊.webp': assetUrl('cards/硬气蛊.webp'),
  '自力更生蛊.webp': assetUrl('cards/自力更生蛊.webp'),
  '棕熊本力蛊.webp': assetUrl('cards/棕熊本力蛊.webp'),
  // 新加入（从 docs/UI/bug/力道 立绘目录补图的力道蛊虫）
  '龙象巨力蛊.webp': assetUrl('cards/龙象巨力蛊.webp'),
  '青牛劳力蛊.webp': assetUrl('cards/青牛劳力蛊.webp'),
  '骏马驰力蛊.webp': assetUrl('cards/骏马驰力蛊.webp'),
  '力量蛊.webp': assetUrl('cards/力量蛊.webp'),
  '白豕蛊.webp': assetUrl('cards/白豕蛊.webp'),
  // 血道蛊虫
  '血气蛊.webp': assetUrl('cards/血气蛊.webp'),
  '血战蛊.webp': assetUrl('cards/血战蛊.webp'),
  '血手印蛊.webp': assetUrl('cards/血手印蛊.webp'),
  '血影蛊.webp': assetUrl('cards/血影蛊.webp'),
  '血颅蛊.webp': assetUrl('cards/血颅蛊.webp'),
  '经血蛊.webp': assetUrl('cards/经血蛊.webp'),
  '血神子.webp': assetUrl('cards/血神子.webp'),
  '血滴子.webp': assetUrl('cards/血滴子.webp'),
  '噬血蛊.webp': assetUrl('cards/噬血蛊.webp'),
  '浴血蛊.webp': assetUrl('cards/浴血蛊.webp'),
  '血沸蛊.webp': assetUrl('cards/血沸蛊.webp'),
  '血怒蛊.webp': assetUrl('cards/血怒蛊.webp'),
  '血幕天华蛊.webp': assetUrl('cards/血幕天华蛊.webp'),
  '血汗蛊.webp': assetUrl('cards/血汗蛊.webp'),
  '血河蛊.webp': assetUrl('cards/血河蛊.webp'),
  '血誓蛊.webp': assetUrl('cards/血誓蛊.webp'),
};

const RARITY_COLOR: Record<string, string> = {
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

// 卡牌大类中文标注（攻蛊/术蛊/势蛊）
const CARD_TYPE_LABEL: Record<string, string> = {
  attack: '攻', skill: '术', power: '势',
};

// 将描述中的关键词替换为带颜色的 span
function highlightDesc(desc: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  // 匹配顺序：本回合伤害+N > 回 X 血 > 真气/护盾/中毒/虚弱/易伤 + 数字 > 真元 > 数字+伤 > 生命阈值 > 扣血/掉血(可带数字) > 抽/摸 X 张牌 > 生命上限/力量/护体 > 自伤 N > 流血 N / N 流血
  const regex = /(本回合伤害) ?([+] ?\d+)|(回) ?(\d+) ?(血)|(\d+) ?(真气|护盾)|(真气|护盾|中毒|虚弱|易伤) ?(\d+)|(真元) ?([+-] ?\d+)|([+]?\d+) ?(点伤|点|伤)|(生命) ?< ?(\d+)%|(扣血|掉血) ?(\d+)?|(抽|摸) ?(\d+) ?(张)?(牌)?|(生命上限) ?([+-] ?\d+)|(力量) ?([+] ?\d+)|(护体 ?\+ ?\d+)|(\+ ?\d+ ?护体)|(自伤) ?(\d+)|(流血) ?(\d+)|(\d+) ?(流血)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(desc)) !== null) {
    if (match.index > last) parts.push(desc.slice(last, match.index));

    if (match[1]) {
      // "本回合伤害 +2" → 本回合增益用 desc-buff（琥珀色）突出
      parts.push(<span key={match.index} className="desc-buff">{match[0]}</span>);
    } else if (match[3]) {
      // "回 12 血" → 治疗数值用 desc-heal
      parts.push(<span key={match.index} className="desc-heal">{match[0]}</span>);
    } else if (match[6]) {
      // "5 真气" 或 "14 护盾" → 数字+词都标蓝
      parts.push(<span key={match.index} className="desc-block">{match[6]} {match[7]}</span>);
    } else if (match[8]) {
      // 真气/护盾/中毒/虚弱/易伤 后跟数字
      const word = match[8];
      const num = match[9];
      let cls = 'desc-block';
      if (word === '中毒') cls = 'desc-poison';
      else if (word === '虚弱') cls = 'desc-weak';
      else if (word === '易伤') cls = 'desc-vuln';
      parts.push(<span key={match.index} className={cls}>{word} {num}</span>);
    } else if (match[10]) {
      // 真元 ±数字：青色
      const num = match[11].replace(/\s/g, '');
      parts.push(<span key={match.index} className="desc-energy">{match[10]} {num}</span>);
    } else if (match[12]) {
      // 数字 + 伤：红色
      parts.push(<span key={match.index} className="desc-dmg">{match[12]} {match[13]}</span>);
    } else if (match[14]) {
      // "生命 < X%" → 阈值用 desc-hp
      parts.push(<span key={match.index} className="desc-hp">{match[14]} {'<'} {match[15]}%</span>);
    } else if (match[16]) {
      // "扣血" / "掉血"（可带数字，如"本次打出扣血 3"）→ 生命流失整体用 desc-hp
      parts.push(<span key={match.index} className="desc-hp">{match[16]}{match[17] ? ' ' + match[17] : ''}</span>);
    } else if (match[18]) {
      // "抽 1 张牌" / "摸 2 张" → 抽牌动作用 desc-draw（翠绿，对比明显），整段（含"牌"字）一起高亮
      parts.push(<span key={match.index} className="desc-draw">{match[0]}</span>);
    } else if (match[22]) {
      // "生命上限 +4" / "永久生命上限 -8" → 薄荷绿突出永久生命变动
      parts.push(<span key={match.index} className="desc-maxhp">{match[22]} {match[23].replace(/\s/g, '')}</span>);
    } else if (match[24]) {
      // "力量 +1" → 琥珀色（与本回合伤害同色系）突出攻击增益
      parts.push(<span key={match.index} className="desc-buff">{match[24]} {match[25].replace(/\s/g, '')}</span>);
    } else if (match[26] || match[27]) {
      // "护体+2" / "+1 护体" → 青蓝突出持久护甲
      parts.push(<span key={match.index} className="desc-guard">{match[26] || match[27]}</span>);
    } else if (match[28]) {
      // "自伤 2" → 自身失血用 desc-selfdmg（血红药丸）突出
      parts.push(<span key={match.index} className="desc-selfdmg">{match[0]}</span>);
    } else if (match[30] || match[32]) {
      // "流血 3" / "2 流血"（含"敌人流血 3""施加 2 流血"）→ 血色药丸突出
      parts.push(<span key={match.index} className="desc-bleed">{match[0]}</span>);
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
  battleZone = false,
}: {
  card: Card;
  onClick?: () => void;
  disabled?: boolean;
  selected?: boolean;
  battleZone?: boolean;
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
  const combat = useGame((s) => s.combat);
  // 转数压制：仅战斗中的手牌/抽蛊堆/弃蛊堆/消耗堆高亮（与 combat.ts 的 rankSurcharge 共用同一公式）。
  // 其余场景（图鉴/商店/奖励/休整等）卡面基础真元显示，不突出附加费。
  const rankPenalty = battleZone ? rankSurcharge(card.rank, player.level) : 0;
  let descText = card.desc;
  if (card.playCondition) {
    // 绝境阈值：随最大生命变化
    const hpThreshold = Math.floor(player.maxHp * card.playCondition.hpPercentBelow);
    descText = descText.replace('{{HP}}', String(hpThreshold));
  }
  if (descText.includes('{{DMG}}')) {
    // 递增值：寻找到含 increment 的攻击/自伤效果，按"基础值 + 递增值*已打出次数"展示本次实际扣血。
    // 已使用次数从战斗状态读取（战斗外/图鉴按首次计），公式与 combat.ts 的 applyEffect 一致。
    const used = combat?.playCount?.[card.defId] ?? 0;
    const rampEffect = card.effects.find((ef) => ef.increment != null && (ef.type === 'attack' || ef.type === 'selfDamage'));
    const dmg = rampEffect ? (rampEffect.value || 0) + (rampEffect.increment || 0) * used : 0;
    descText = descText.replace('{{DMG}}', String(dmg));
  }
  // 实时真实伤害（仅战斗内、且为攻击卡时）：含当前力量 / 本回合攻击增益 / 易伤 / 联动
  let realDmg = 0;
  // 实时真实真气（仅战斗内、且为防御卡时）：含护体 / 流派真气加成 / 联动额外真气
  let realBlock = 0;
  if (combat) {
    const p = combat.player;
    const en = combat.enemy;
    const vuln = en?.debuffs?.vulnerable ? 1.5 : 1;
    const combo = combat.comboSchool === card.school;
    const defBonus = p.relics
      .filter((r) => r.school === card.school && r.schoolDefendBonus)
      .reduce((s, r) => s + (r.schoolDefendBonus || 0), 0);
    const guard = p.guard || 0;
    for (const e of card.effects) {
      if (e.type === 'attack' && e.target !== 'self') {
        let d = (e.value || 0) + (p.power || 0) + (p.attackBuff || 0);
        if (combo) d += e.comboValue || 0;
        realDmg += Math.round(d * vuln);
      } else if (e.type === 'defend') {
        let b = Math.round((e.value || 0) * (1 + defBonus / 100));
        if (combo) b += e.comboValue || 0;
        realBlock += b + guard;
      }
    }
  }

  return (
    <div
      className={`card ink-card ${disabled ? 'card-disabled' : ''} ${selected ? 'card-selected' : ''} ${exhaust ? 'card-exhaust' : ''} ${retain ? 'card-retain' : ''}`}
      style={{ borderColor: color, boxShadow: selected ? undefined : `0 0 10px ${color}55` }}
      onClick={onClick}
    >
      {/* 宣纸纹理与水墨晕染层 */}
      <div className="ink-wash" aria-hidden />
      <div className={`card-top${immortal ? ' card-top-immortal' : ''}`}>
        <span className={`card-cost${rankPenalty > 0 ? ' card-cost-penalty' : ''}`} title={rankPenalty > 0 ? `转数压制：主角转数低于蛊虫 ${card.rank} 转，催动额外 +${rankPenalty} 真元` : undefined}>真元 {card.cost}</span>
        <span className="card-type-tag">{typeLabel}</span>
        {immortal
          ? <span className="card-immortal-tag">仙蛊·{card.rank}转</span>
          : <span className="card-rank">{card.rank}转</span>}
      </div>
      {/* 卡面立绘区：统一 16:9 占位，有图出图、无图出章 */}
      <div className={`card-art${card.upgraded ? ' card-art-upg' : ''}`}>
        {artUrl ? (
          <img src={artUrl} alt={card.name} draggable={false} decoding="async" loading="eager" />
        ) : (
          <div className="card-seal" style={{ background: seal }}>{SCHOOL_ICON[card.school] || '✿'}</div>
        )}
        {card.upgraded && <span className="card-art-shine" aria-hidden />}
      </div>
      <div className="card-name-row">
        <span className="card-name" style={{ color }}>{card.name}</span>
      </div>
      <div className="card-school-row">
        <span className="card-school-left">
          {retain ? <span className="card-name-tag card-retain-tag">保留</span> : null}
        </span>
        <span className="card-school">{card.school}</span>
        <span className="card-school-right">
          {exhaust ? <span className="card-name-tag card-exhaust-tag">消耗</span> : null}
        </span>
      </div>
      <div className="card-desc">{highlightDesc(descText)}</div>
      {realBlock > 0 && <span className="card-block-now" title="当前真实真气（含护体/流派真气加成/联动）">{realBlock}</span>}
      {realDmg > 0 && <span className="card-dmg-now" title="当前真实伤害（含力量/攻击增益/易伤/联动）">{realDmg}</span>}
    </div>
  );
}
