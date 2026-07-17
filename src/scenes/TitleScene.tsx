import { useGame } from '../store/gameStore';

interface Props {
  onOpenCompendium: () => void;
  onOpenConfig: () => void;
}

// 江湖水墨风开始主界面
export default function TitleScene({ onOpenCompendium, onOpenConfig }: Props) {
  const startGame = useGame((s) => s.startGame);
  const restart = useGame((s) => s.restart);
  const scene = useGame((s) => s.scene);
  const hasSave = scene === 'title' && useGame.getState().map !== null;

  return (
    <div className="title-scene">
      {/* 右上：跳过/继续 按钮 */}
      {hasSave && (
        <button
          className="title-skip-btn"
          onClick={() => {
            // 直接恢复上一局进度
            useGame.setState({ scene: 'map' });
          }}
        >
          跳过
        </button>
      )}

      <div className="title-content">
        {/* 装饰横线：呼应参考图标题上下短横 */}
        <div className="title-rule title-rule-top" aria-hidden>
          <span className="title-rule-line" />
        </div>

        <h1 className="title-calligraphy">大爱仙尊</h1>

        <div className="title-rule title-rule-bottom" aria-hidden>
          <span className="title-rule-line" />
        </div>

        <p className="title-subtitle">蛊界登阶 · 成尊永生</p>

        <div className="title-actions">
          <button className="title-btn title-btn-primary" onClick={startGame}>
            <span className="title-btn-text">春秋蝉鸣 少年归</span>
            <span className="title-btn-edge" />
          </button>
          <button className="title-btn title-btn-secondary" onClick={onOpenCompendium}>
            <span className="title-btn-text">蛊虫·至宝 图鉴</span>
            <span className="title-btn-edge" />
          </button>
          <button className="title-btn title-btn-secondary" onClick={onOpenConfig}>
            <span className="title-btn-text">⚙ 配置工具</span>
            <span className="title-btn-edge" />
          </button>
        </div>

        <p className="title-hint">
          提示：催动蛊虫需耗真元，同流派连续出手可成「杀招」，获得额外效果。
        </p>
      </div>
    </div>
  );
}
