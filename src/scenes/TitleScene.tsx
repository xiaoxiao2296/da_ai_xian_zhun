import { useGame } from '../store/gameStore';

interface Props {
  onOpenCompendium: () => void;
}

export default function TitleScene({ onOpenCompendium }: Props) {
  const startGame = useGame((s) => s.startGame);
  const loadGame = useGame((s) => s.loadGame);
  const hasSave = useGame((s) => s.hasSave);
  const setShowSettings = useGame((s) => s.setShowSettings);

  return (
    <div className="title-scene">
      <button className="btn-collection title-settings-btn" onClick={() => setShowSettings(true)}>⚙ 设置</button>
      <div className="title-content">
        <div className="title-rule title-rule-top" aria-hidden>
          <span className="title-rule-line" />
        </div>
        <h1 className="title-calligraphy">大爱仙尊</h1>
        <div className="title-rule title-rule-bottom" aria-hidden>
          <span className="title-rule-line" />
        </div>
        <p className="title-subtitle">蛊界登阶 · 成尊永生</p>
        <div className="title-actions">
          {hasSave && (
            <button className="title-btn title-btn-continue" onClick={loadGame}>
              <span className="title-btn-text">少年归</span>
              <span className="title-btn-edge" />
            </button>
          )}
          <button className="title-btn title-btn-primary" onClick={startGame}>
            <span className="title-btn-text">春秋蝉鸣</span>
            <span className="title-btn-edge" />
          </button>
          <button className="title-btn title-btn-secondary" onClick={onOpenCompendium}>
            <span className="title-btn-text">蛊虫·至宝 图鉴</span>
            <span className="title-btn-edge" />
          </button>
        </div>
        <p className="title-hint">
          提示：催动蛊虫需耗真元，同流派连续出手可成「杀招」，获得额外效果。
          <br />
          【少年归】：继续游戏  【春秋蝉鸣】：新游戏。
        </p>
      </div>
    </div>
  );
}
