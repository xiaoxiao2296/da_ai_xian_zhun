import { useState, useEffect, useRef } from 'react';
import { useGame } from './store/gameStore';
import MapScene from './scenes/MapScene';
import BattleScene from './scenes/BattleScene';
import RewardScene from './scenes/RewardScene';
import EventScene from './scenes/EventScene';
import ShopScene from './scenes/ShopScene';
import RestScene from './scenes/RestScene';
import ResultScene from './scenes/ResultScene';
import InkBackground from './components/InkBackground';
import BgmToggle from './components/BgmToggle';
import CollectionPanel from './components/CollectionPanel';
import TitleScene from './scenes/TitleScene';
import ConfigScene from './scenes/ConfigScene';

export default function App() {
  const scene = useGame((s) => s.scene);
  const [showCompendium, setShowCompendium] = useState(false);
  const phoneRef = useRef<HTMLDivElement>(null);

  // 将固定 874x402 的手机屏整体缩放以适配任意真实窗口
  useEffect(() => {
    const fit = () => {
      const el = phoneRef.current;
      if (!el || !el.offsetWidth) return;
      const scale = Math.min(
        window.innerWidth / el.offsetWidth,
        window.innerHeight / el.offsetHeight,
        1.6,
      );
      el.style.transform = `scale(${scale})`;
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  return (
    <div className="phone-stage">
      <div className="phone-screen" ref={phoneRef}>
        <div className="app">
      <InkBackground />
      <BgmToggle />
      {scene === 'title' && (
        <TitleScene
          onOpenCompendium={() => setShowCompendium(true)}
          onOpenConfig={() => useGame.setState({ scene: 'config' })}
        />
      )}
      {scene === 'map' && <MapScene />}
      {scene === 'battle' && <BattleScene />}
      {scene === 'reward' && <RewardScene />}
      {scene === 'event' && <EventScene />}
      {scene === 'shop' && <ShopScene />}
      {scene === 'rest' && <RestScene />}
      {scene === 'result' && <ResultScene />}
      {scene === 'config' && (
        <ConfigScene onClose={() => useGame.setState({ scene: 'title' })} />
      )}
      {showCompendium && <CollectionPanel onClose={() => setShowCompendium(false)} />}
        </div>
      </div>
    </div>
  );
}
