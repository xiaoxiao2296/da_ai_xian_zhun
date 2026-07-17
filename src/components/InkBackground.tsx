import { useGame } from '../store/gameStore';

// 修仙水墨风背景装饰层：
// - 标题场景：对弈图（江湖对峙意境）
// - 第一章：wuzu.png 地图底图
// - 其它章节：纯 SVG 水墨山水
export default function InkBackground() {
  const scene = useGame((s) => s.scene);
  const chapter = useGame((s) => s.map?.chapter);

  // 标题主界面：对弈图作为沉浸背景
  if (scene === 'title') {
    return (
      <div
        className="ink-bg ink-bg-title"
        style={{
          backgroundImage: 'url(/backgrounds/duiyi.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
        aria-hidden
      >
        <div className="ink-bg-overlay ink-bg-title-overlay" />
        {/* 漂浮光斑：营造仙侠意境 */}
        <div className="ink-stars" aria-hidden>
          {Array.from({ length: 22 }).map((_, i) => (
            <span
              key={i}
              className={`star s${i % 4}`}
              style={{
                left: `${(i * 47 + 13) % 100}%`,
                top: `${(i * 31 + 7) % 60}%`,
                animationDelay: `${(i * 0.4).toFixed(2)}s`,
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (chapter === 1) {
    return (
      <div
        className="ink-bg ink-bg-wuzu"
        style={{
          backgroundImage: 'url(/backgrounds/wuzu.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
        aria-hidden
      >
        <div className="ink-bg-overlay" />
      </div>
    );
  }

  return (
    <div className="ink-bg" aria-hidden>
      {/* 远山层（多重用墨，近浓远淡） */}
      <svg className="ink-mountains" viewBox="0 0 1200 400" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="m1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3a4452" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#1a1426" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id="m2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#566077" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#2a2436" stopOpacity="0.8" />
          </linearGradient>
        </defs>
        <path className="m-range m-far" fill="url(#m2)" d="M0 260 Q150 180 320 240 T640 220 Q820 160 1000 230 T1200 210 L1200 400 L0 400 Z" />
        <path className="m-range m-near" fill="url(#m1)" d="M0 320 Q200 250 420 300 T780 290 Q980 240 1200 300 L1200 400 L0 400 Z" />
      </svg>
      {/* 云雾 */}
      <div className="ink-mist" />
      {/* 墨竹（左下角点缀） */}
      <svg className="ink-bamboo" viewBox="0 0 120 400" preserveAspectRatio="xMinYMax meet">
        <g stroke="#1c2a22" strokeWidth="6" strokeLinecap="round" fill="none" opacity="0.55">
          <path d="M30 400 L34 120" />
          <path d="M34 300 L60 280" />
          <path d="M33 230 L66 205" />
          <path d="M34 160 L62 140" />
        </g>
        <g fill="#26352b" opacity="0.5">
          <path d="M60 280 Q110 250 120 290 Q90 300 60 280 Z" />
          <path d="M66 205 Q116 175 126 215 Q96 225 66 205 Z" />
          <path d="M62 140 Q112 110 122 150 Q92 160 62 140 Z" />
        </g>
      </svg>
      {/* 墨点飘落 */}
      <div className="ink-petals">
        {Array.from({ length: 10 }).map((_, i) => (
          <span key={i} className={`petal p${i % 5}`} style={{ left: `${(i * 11 + 5) % 100}%`, animationDelay: `${i * 0.7}s` }} />
        ))}
      </div>
    </div>
  );
}
