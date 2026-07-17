import { useGame, MAX_CHAPTER, HIDDEN_CHAPTER } from '../store/gameStore';

export default function ResultScene() {
  const {
    resultWin, isFinalWin, hiddenAvailable,
    nextChapter, enterHidden, restart, chapter, player,
  } = useGame();

  const isHiddenLayer = chapter >= HIDDEN_CHAPTER;
  // 标题与文案
  let title = '💀 陨落蛊界';
  if (resultWin) {
    if (isHiddenLayer) title = '🌌 秘境登顶';
    else if (isFinalWin) title = '🏆 登临绝巅';
    else title = '⚔ 破关而上';
  }

  return (
    <div className="scene result-scene">
      <h2 className="scene-title">{title}</h2>

      {resultWin ? (
        isHiddenLayer ? (
          <p>你踏破隐藏秘境，斩杀混沌蛊母·无极——超脱三界，成就无上仙尊！</p>
        ) : isFinalWin ? (
          <p>你已登临此塔绝巅（第 {MAX_CHAPTER} 章），斩落第 {MAX_CHAPTER} 章诸尊，得证大道！</p>
        ) : (
          <p>你已登临第 {chapter} 章之巅，破关而上，前路更险。</p>
        )
      ) : (
        <p>你的修行止步于第 {chapter} 章。来日方长，再战蛊界。</p>
      )}

      {resultWin && hiddenAvailable && (
        <p className="hidden-hint">✨ 天地异变，混沌秘境入口悄然浮现……是否踏入？</p>
      )}

      <div className="result-stats">
        <div>到达：第 {chapter} 章{isHiddenLayer ? '（隐藏秘境）' : ` / 共 ${MAX_CHAPTER} 章`}</div>
        <div>生命：{player.hp}/{player.maxHp}</div>
        <div>牌组：{player.deck.length} 枚蛊虫</div>
        <div>至宝：{player.relics.length} 件</div>
        <div>元石：{player.yuanStone}</div>
      </div>

      <div className="result-actions">
        {/* 前两层通关：进入下一层 */}
        {resultWin && !isFinalWin && chapter < MAX_CHAPTER && (
          <button className="btn-primary" onClick={nextChapter}>进入第 {chapter + 1} 层</button>
        )}
        {/* 第 3 层通关且触发隐藏层：挑战隐藏秘境 */}
        {resultWin && isFinalWin && hiddenAvailable && (
          <button className="btn-primary btn-hidden" onClick={enterHidden}>踏入隐藏秘境（最终试炼）</button>
        )}
        <button className="btn-skip" onClick={restart}>回到标题</button>
      </div>
    </div>
  );
}
