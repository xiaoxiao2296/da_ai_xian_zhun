import { useState, useRef, useEffect, useLayoutEffect, type MouseEvent } from 'react';
import { useGame } from '../store/gameStore';
import { currentIntent, previewEnemyDamage } from '../game/combat';
import CardView from '../components/Card';
import RelicCard from '../components/RelicCard';
import PlayerPortrait from '../components/PlayerPortrait';
import EnemyPortrait from '../components/EnemyPortrait';
import CollectionPanel from '../components/CollectionPanel';
import BattleLogModal from '../components/BattleLogModal';
import { useDragScroll } from '../hooks/useDragScroll';
import type { Card } from '../game/types';
import LevelBadge from '../components/LevelBadge';
import { KILLER_MOVE_DEFS } from '../data/killerMoves';
import { describeKillerMove } from '../game/combat';

// 状态标签悬浮提示文案（鼠标悬停在 中毒/虚弱/易伤 等标签上时显示机制说明）
const STATUS_TIPS: Record<string, string> = {
  poison: '中毒：回合结束时被造成等量伤害，可被真气抵挡，每回合 -1 层。',
  bleed: '流血：回合结束时损失等同层数的生命（无法被真气抵挡），流逝的生命力被对方吸收，每回合减少一半层数。',
  weak: '虚弱：造成的伤害降低 25%，每回合 -1 层。',
  vulnerable: '易伤：受到的伤害提高 50%，每回合 -1 层。',
  energy: '真元：用于催动蛊虫，每回合开始回满。',
  block: '真气：抵挡敌方造成的伤害，回合结束清零。',
  power: '力量：攻击类效果额外 +N 点伤害，持续整场战斗，不会随回合递减。',
  damage: '伤害：本回合攻击类效果造成的伤害 +N（可叠加），回合结束清零。',
  guard: '护体：获取真气效果额外+N 点真气，回合结束不清零。',
  immortalEssence: '仙元：用于施展仙道杀招，固定上限 3，仅「仙元突破」可额外提升。',
};

type Modal =
  | { kind: 'relics' }
  | { kind: 'pile'; title: string; cards: Card[] }
  | null;

export default function BattleScene() {
  const { combat, playHandCard, endCombatTurn, useKillerMove, player, setShowSettings, toast, setToast } = useGame();
  const cardShake = useGame((s) => s.cardShake);
  const [modal, setModal] = useState<Modal>(null);
  const [showCollection, setShowCollection] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [pHit, setpHit] = useState(0);
  const [eHit, setEHit] = useState(0);
  const prevP = useRef(combat?.player.hp);
  const prevE = useRef(combat?.enemy.hp);
  const handRef = useRef<HTMLDivElement>(null);
  const modalBodyRef = useRef<HTMLDivElement>(null);
  useDragScroll(modalBodyRef);
  const [handOverlap, setHandOverlap] = useState(0);
  // 出牌二次确认：首次点击选中放大预览，再次点击同一张才真正打出（防误触）
  const [selectedOrig, setSelectedOrig] = useState<number | null>(null);
  // 用 ref 持有最新 combat，供 ResizeObserver 回调读取，避免闭包取到过期手牌
  const combatRef = useRef(combat);
  combatRef.current = combat;
  // 至宝两行显示不下时省略：隐藏末尾被裁的至宝，并在行末显示一个可点击的 +N 标签（与至宝同行、同样式）
  const relicsRef = useRef<HTMLDivElement>(null);
  const hiddenRelicsRef = useRef(0);
  useLayoutEffect(() => {
    const el = relicsRef.current;
    if (!el) return;
    const applyHidden = (count: number) => {
      const chips = Array.from(el.querySelectorAll<HTMLElement>('.relic-chip:not(.relic-more)'));
      chips.forEach((c, i) => c.classList.toggle('relic-hidden', count > 0 && i >= chips.length - count));
      const more = el.querySelector<HTMLElement>('.relic-more');
      if (more) { more.style.display = count > 0 ? '' : 'none'; more.textContent = `+${count}`; }
    };
    const measure = () => {
      const chips = Array.from(el.querySelectorAll<HTMLElement>('.relic-chip:not(.relic-more)'));
      const more = el.querySelector<HTMLElement>('.relic-more');
      if (chips.length === 0) { hiddenRelicsRef.current = 0; if (more) more.style.display = 'none'; return; }
      // 测量时把 +N 也纳入布局，才能正确计算它本身占用的槽位
      chips.forEach((c) => c.classList.remove('relic-hidden'));
      if (more) more.style.display = '';
      const baseTop = el.getBoundingClientRect().top;
      // 1) 统计落在第三行及以上的真实至宝数量
      let count = 0;
      for (let i = chips.length - 1; i >= 0; i--) {
        const top = chips[i].getBoundingClientRect().top - baseTop;
        if (top + chips[i].offsetHeight > el.clientHeight) count++;
        else break;
      }
      // 2) 隐藏这些至宝后，再循环多藏一颗，确保 +N 自身也落在第二行内（而非被裁的第三行）
      let n = count;
      while (n < chips.length) {
        applyHidden(n);
        if (!more) break;
        const mtop = more.getBoundingClientRect().top - baseTop;
        if (mtop + more.offsetHeight <= el.clientHeight) break;
        n++;
      }
      hiddenRelicsRef.current = n;
      applyHidden(n);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [player.relics]);
  // 空放（催动失败）等瞬时提示：出现后 1 秒自动消失
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 1000);
    return () => clearTimeout(t);
  }, [toast, setToast]);
  // 按手牌数量 + 手牌区实时宽度动态计算重叠：区够宽则不重叠；
  // 区变窄时相邻牌向左叠以容纳，避免越界盖住右侧「结束回合」按钮。
  // 除手牌数变化外，窗口/容器宽度变化也要重算 —— 用 ResizeObserver 监听 .hand 宽度。
  const recomputeOverlap = () => {
    const hand = handRef.current;
    const c = combatRef.current;
    if (!hand || !c) return;
    const n = c.hand.length;
    if (n <= 1) { setHandOverlap(0); return; }
    const cardEl = hand.querySelector('.ink-card') as HTMLElement | null;
    const cardW = cardEl ? cardEl.offsetWidth : 126; // 兜底与 .card.ink-card width(126) 同步
    const avail = hand.clientWidth - 16 - 10; // 减 .hand 左右 padding(8*2) + 右侧按钮安全距(10)
    const total = n * cardW;
    if (total <= avail) { setHandOverlap(0); return; }
    const ov = (total - avail) / (n - 1);
    setHandOverlap(Math.max(0, Math.min(ov, cardW * 0.72))); // 最多叠 72% 防过度
  };
  useLayoutEffect(() => {
    const hand = handRef.current;
    if (!hand) return;
    recomputeOverlap();
    const ro = new ResizeObserver(() => recomputeOverlap());
    ro.observe(hand);
    return () => ro.disconnect();
  }, [combat?.hand.length]);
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
  // 预测敌人实际伤害：虚弱(-25%) / 减攻(flat) / 削弱意图(×mult，如见面曾相识-50%)，
  // 与引擎共用 previewEnemyDamage，确保意图显示值 == 真实结算值
  const isDmgIntent = intent.type === 'attack' || intent.type === 'charge';
  const mult = combat.enemyIntentMult && combat.enemyIntentMult !== 1 ? combat.enemyIntentMult : 1;
  const predicted = isDmgIntent ? previewEnemyDamage(combat.enemy, intent.value || 0, mult) : (intent.value || 0);
  const intentDisplay = intent.value != null && String(intent.value) !== String(predicted)
    ? { ...intent, desc: intent.desc.replace(String(intent.value), String(predicted)) }
    : intent;

  // 意图文本拆分为「招式名 + 效果详情」，并给每种意图类型配一个图标徽章
  const INTENT_ICON: Record<string, string> = { attack: '⚔', charge: '💥', defend: '🛡', poison: '☠', attackDown: '🔻' };
  const intentIcon = INTENT_ICON[intentDisplay.type] ?? '❔';
  const intentColon = intentDisplay.desc.indexOf('：');
  const intentName = intentColon >= 0 ? intentDisplay.desc.slice(0, intentColon) : '';
  const intentDetail = intentColon >= 0 ? intentDisplay.desc.slice(intentColon + 1) : intentDisplay.desc;
  // 所有手牌均无法打出（真元不足 / 未达打出门槛）时，结束回合按钮才流光提示
  const isUnplayable = (c: typeof combat.hand[number]) =>
    c.cost > combat.player.energy ||
    (c.playCondition != null && combat.player.hp > combat.player.maxHp * c.playCondition.hpPercentBelow);
  const allUnplayable = combat.hand.length > 0 && combat.hand.every(isUnplayable);

  // 切换战斗 / 重抽手牌时清空选中态，避免悬空选中
  useEffect(() => { setSelectedOrig(null); }, [combat]);

  // —— 出牌动画 ——
  // 打出蛊虫时先播放「腾空飞向敌方 / 发光消散」动画，动画结束后才真正从手牌移除，避免瞬间消失的生硬感。
  // 用 state 驱动渲染、ref 供 setTimeout 闭包内判断，保证两者一致。
  const [playingOut, setPlayingOut] = useState<Set<string>>(new Set());
  const playingOutRef = useRef<Set<string>>(new Set());
  const markPlaying = (id: string, on: boolean) => {
    setPlayingOut((prev) => {
      const next = new Set(prev);
      if (on) next.add(id); else next.delete(id);
      return next;
    });
    if (on) playingOutRef.current.add(id); else playingOutRef.current.delete(id);
  };
  // 攻击类蛊虫：腾空后飞向敌人；其余（防御/增益/势蛊）原地发光消散
  const isCastCard = (c: Card) => !c.effects.some((e) => e.type === 'attack');
  const triggerPlay = (orig: number) => {
    if (combat.over) return;
    const card = combat.hand[orig];
    if (!card || playingOutRef.current.has(card.id)) return;
    // 先播动画，动画结束后（用最新 combat 重新定位该牌索引）再真正出牌移除
    markPlaying(card.id, true);
    window.setTimeout(() => {
      markPlaying(card.id, false);
      const latest = combatRef.current;
      if (!latest || latest.over) return; // 战斗已结算（如该牌为击杀牌），不再出牌
      const idx = latest.hand.findIndex((c) => c.id === card.id);
      if (idx >= 0) playHandCard(idx);
    }, 250);
  };

  // 首次点击=选中放大预览；再次点击同一张=打出（不可打出的牌仅预览，二次点击取消）
  const handleHandClick = (orig: number) => {
    if (selectedOrig === orig) {
      // 再次点击同一张：可打出则打出，否则仅取消预览
      if (!isUnplayable(combat.hand[orig])) triggerPlay(orig);
      setSelectedOrig(null);
    } else {
      // 点其它牌=直接选中预览（切换）；点空白取消由 handleBackgroundClick 处理
      setSelectedOrig(orig);
    }
  };
  const handleEndTurn = () => { setSelectedOrig(null); endCombatTurn(); };

  // 点击选中牌以外的任意区域（空白/其它 UI）即取消选中；点卡面本身不触发
  const handleBackgroundClick = (e: MouseEvent) => {
    if (selectedOrig === null) return;
    if ((e.target as HTMLElement).closest('.ink-card')) return;
    setSelectedOrig(null);
  };

  // 手牌自动排序：同流派相邻（利于联动），流派内按 费用→转数→名称 升序；
  // orig 保留在 combat.hand 中的原始索引，点击出牌时仍按原始索引打出，避免排错牌
  const SCHOOL_ORDER: Record<string, number> = { 力道: 0, 智道: 1, 炼道: 2, 血道: 3, 食道: 4, 变化道: 5 };
  const handView = combat.hand
    .map((card, orig) => ({ card, orig }))
    .sort((a, b) => {
      const s = (SCHOOL_ORDER[a.card.school] ?? 9) - (SCHOOL_ORDER[b.card.school] ?? 9);
      if (s !== 0) return s;
      if (a.card.cost !== b.card.cost) return a.card.cost - b.card.cost;
      if (a.card.rank !== b.card.rank) return a.card.rank - b.card.rank;
      return a.card.name.localeCompare(b.card.name, 'zh');
    });

  return (
      <div className={`scene battle-scene${cardShake ? '' : ' no-card-shake'}`} onClick={handleBackgroundClick}>
      <div className="map-header">
        <div>
          <h2 className="scene-title">战斗</h2>
        </div>
        <div className="player-mini">
          生命 {player.hp}/{player.maxHp} ｜ 元石 {player.yuanStone} ｜ 蛊虫 {player.deck.length} ｜ 至宝 {player.relics.length}
          <LevelBadge />
          <button className="btn-collection" onClick={() => setShowCollection(true)}>查看蛊虫/至宝</button>
          <button className="btn-collection" onClick={() => setShowSettings(true)}>⚙ 设置</button>
        </div>
      </div>
      <div className="battle-top">
        <div className="combatant player-combatant">
          <PlayerPortrait hit={pHit > 0} />
          <div className="player-panel" key={`p${combat.player.hp}`}>
            <span className="combatant-name">古月方源</span>
            <div className="hp-bar">
              <div className="bar"><div className="bar-fill hp" style={{ width: `${(combat.player.hp / combat.player.maxHp) * 100}%` }} /></div>
              <span>{combat.player.hp}/{combat.player.maxHp}</span>
            </div>
            <div className="stats">
              <span className="status-tip">
                <span className="essence essence-flow">仙元 {combat.player.immortalEssence}</span>
                <span className="tip-pop">{STATUS_TIPS.immortalEssence}</span>
              </span>
              <span className="status-tip">
                <span className="energy energy-flow">真元 {combat.player.energy}</span>
                <span className="tip-pop">{STATUS_TIPS.energy}</span>
              </span>
            {combat.player.block > 0 && (
              <span className="status-tip">
                <span className="block block-pulse">真气 {combat.player.block}</span>
                <span className="tip-pop">{STATUS_TIPS.block}</span>
              </span>
            )}
              {combat.player.attackBuff !== 0 && (
                <span className="status-tip">
                  <span className="buff">伤害 {combat.player.attackBuff > 0 ? '+' : ''}{combat.player.attackBuff}</span>
                  <span className="tip-pop">{STATUS_TIPS.damage}</span>
                </span>
              )}
              {combat.player.power !== 0 && (
              <span className="status-tip">
                <span className="buff buff-power">力量 {(combat.player.power ?? 0) > 0 ? '+' : ''}{combat.player.power}</span>
                <span className="tip-pop">{STATUS_TIPS.power}</span>
              </span>
            )}
              {combat.player.guard !== 0 && (
                <span className="status-tip">
                  <span className="buff buff-guard">护体 {combat.player.guard}</span>
                  <span className="tip-pop">{STATUS_TIPS.guard}</span>
                </span>
              )}
              {combat.player.debuffs?.poison ? <span className="status-tip"><span className="poison">中毒 {combat.player.debuffs.poison}</span><span className="tip-pop">{STATUS_TIPS.poison}</span></span> : null}
              {combat.player.debuffs?.bleed ? <span className="status-tip"><span className="bleed">流血 {combat.player.debuffs.bleed}</span><span className="tip-pop">{STATUS_TIPS.bleed}</span></span> : null}

              {combat.noDraw ? <span className="no-draw">禁抽</span> : null}
            </div>
            <div className="relics" ref={relicsRef}>
              {player.relics.map((r) => (
                <button key={r.id} className="relic-chip" title="点击查看全部至宝" onClick={() => setModal({ kind: 'relics' })}>
                  {r.name}
                </button>
              ))}
              {/* 仅当存在至宝时渲染 +N 省略标签；默认隐藏，由测量逻辑在确有被裁至宝时才显示，避免无至宝/全部装得下时残留 +0 */}
              {player.relics.length > 0 && (
                <button className="relic-chip relic-more" style={{ display: 'none' }} title="点击查看全部至宝" onClick={() => setModal({ kind: 'relics' })}>+0</button>
              )}
            </div>
          </div>
        </div>

        <div className="combatant enemy-combatant">
          <div className="enemy-panel" key={`e${combat.enemy.hp}`}>
            <span className={`combatant-name enemy-name ${combat.enemy.isBoss ? 'boss' : ''} ${combat.enemy.isElite ? 'elite' : ''}`}>
              {combat.enemy.name}
              {combat.enemy.isBoss && ' 👑'}
              {combat.enemy.isElite && ' 💀'}
            </span>
            <div className="hp-bar">
              <span>{combat.enemy.hp}/{combat.enemy.maxHp}</span>
              <div className="bar"><div className="bar-fill enemy-hp" style={{ width: `${(combat.enemy.hp / combat.enemy.maxHp) * 100}%` }} /></div>
            </div>
            <div className="enemy-stats">
              {combat.enemy.block > 0 && (
                <span className="status-tip">
                  <span className="block block-pulse">真气 {combat.enemy.block}</span>
                  <span className="tip-pop">{STATUS_TIPS.block}</span>
                </span>
              )}
              {combat.enemy.debuffs?.poison ? <span className="status-tip"><span className="poison">中毒 {combat.enemy.debuffs.poison}</span><span className="tip-pop">{STATUS_TIPS.poison}</span></span> : null}
              {combat.enemy.debuffs?.bleed ? <span className="status-tip"><span className="bleed">流血 {combat.enemy.debuffs.bleed}</span><span className="tip-pop">{STATUS_TIPS.bleed}</span></span> : null}
              {combat.enemy.debuffs?.weak ? <span className="status-tip"><span className="weak">虚弱 {combat.enemy.debuffs.weak}</span><span className="tip-pop">{STATUS_TIPS.weak}</span></span> : null}
              {combat.enemy.debuffs?.vulnerable ? <span className="status-tip"><span className="vulnerable">易伤 {combat.enemy.debuffs.vulnerable}</span><span className="tip-pop">{STATUS_TIPS.vulnerable}</span></span> : null}
            </div>
            <div className={`intent intent-${intentDisplay.type}`} title="敌人下回合意图">
              {!combat.enemy.charged && intent.type === 'charge' && <span className="intent-charge">⚡蓄力中</span>}
              {combat.enemy.charged && <span className="intent-release">释放蓄力</span>}
              <span className="intent-badge">{intentIcon}</span>
              <span className="intent-body">
                {intentName && !combat.enemy.charged && <span className="intent-name">{intentName}</span>}
                <span className="intent-detail">{intentDetail}</span>
              </span>
            </div>
          </div>
          <EnemyPortrait enemy={combat.enemy} hit={eHit > 0} />
        </div>
      </div>

      <div className="battle-hand-row">
      <div className="combo-panel">
        {/* <div className="combo-title">仙道杀招区</div> */}
        <div className="km-list">
          {(player.killerMoves ?? []).map((id) => {
            const km = KILLER_MOVE_DEFS[id];
            if (!km) return null;
            const charges = combat.kmCharges[id] ?? 0;
            const disabled = charges <= 0 || combat.player.immortalEssence < km.cost || combat.over;
            return (
              <button
                key={id}
                className={`km-tag${disabled ? ' disabled' : ''}`}
                disabled={disabled}
                onClick={() => useKillerMove(id)}
              >
                <span className="km-name">{km.name}</span>
                <span className="km-tip">{describeKillerMove(km, player.level)}</span>
              </button>
            );
          })}
          {(player.killerMoves ?? []).length === 0 && <div className="combo-empty">未得仙道杀招</div>}
        </div>
      </div>
      <div className="hand" ref={handRef}>
        {handView.map(({ card, orig }, i) => {
          const isPlaying = playingOutRef.current.has(card.id);
          return (
            <div
              className={`hand-slot${selectedOrig === orig ? ' selected-slot' : ''}${isPlaying ? ' card-playing-out' : ''}${isPlaying && isCastCard(card) ? ' card-play-cast' : ''}`}
              key={card.id}
              style={{ animationDelay: `${i * 0.06}s`, marginLeft: i === 0 ? 0 : -handOverlap }}
            >
              <CardView
                card={card}
                disabled={isUnplayable(card)}
                selected={selectedOrig === orig}
                battleZone
                onClick={() => handleHandClick(orig)}
              />
            </div>
          );
        })}
      </div>

      <div className="battle-bottom">
        <div className="pile-info">
          <button className="pile-btn" onClick={() => setModal({ kind: 'pile', title: '抽蛊堆', cards: combat.drawPile })}>抽蛊堆 {combat.drawPile.length}</button>
          <span className="pile-sep">｜</span>
          <button className="pile-btn" onClick={() => setModal({ kind: 'pile', title: '弃蛊堆', cards: combat.discardPile })}>弃蛊堆 {combat.discardPile.length}</button>
          <span className="pile-sep">｜</span>
          <button className="pile-btn pile-exhaust" onClick={() => setModal({ kind: 'pile', title: '消耗堆', cards: combat.exhaustPile })}>消耗 {combat.exhaustPile.length}</button>
        </div>
        <div className={`hand-count-bottom${combat.hand.length >= 10 ? ' full' : ''}`}>手牌 {combat.hand.length}/10</div>
        <div className="battle-bottom-right">
          <div className="battle-bottom-actions">
            <button className="btn-log" onClick={() => setShowLog(true)}>战报</button>
            <button className={`btn-end${allUnplayable ? ' glow' : ''}`} onClick={handleEndTurn} disabled={combat.over}>结束</button>
          </div>
        </div>
      </div>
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
            <div className="collection-body" ref={modalBodyRef}>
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
                    {modal.cards.map((c) => <CardView key={c.id} card={c} battleZone />)}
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
      {showLog && <BattleLogModal log={combat.log} onClose={() => setShowLog(false)} />}
      {toast && <div className="combat-toast">{toast}</div>}
    </div>
  );
}
