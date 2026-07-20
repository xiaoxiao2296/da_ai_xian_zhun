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
import CollectionPanel from './components/CollectionPanel';
import TitleScene from './scenes/TitleScene';
import ConfigScene from './scenes/ConfigScene';
import SettingsModal from './components/SettingsModal';
import { startBgm } from './audio/bgm';

export default function App() {
  const scene = useGame((s) => s.scene);
  const cardShake = useGame((s) => s.cardShake);
  const [showCompendium, setShowCompendium] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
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

  // 仙乐（BGM）在首次用户交互后自动启动，规避浏览器自动播放限制。
  // 静音开关已收归「设置」面板统一管理。
  useEffect(() => {
    const kick = () => {
      startBgm();
      window.removeEventListener('pointerdown', kick);
      window.removeEventListener('keydown', kick);
    };
    window.addEventListener('pointerdown', kick);
    window.addEventListener('keydown', kick);
    return () => {
      window.removeEventListener('pointerdown', kick);
      window.removeEventListener('keydown', kick);
    };
  }, []);

  return (
    <div className="phone-stage">
      <div className={`phone-screen${cardShake ? '' : ' no-card-shake'}`} ref={phoneRef}>
        <div className="app">
      <InkBackground />
      {scene === 'title' && (
        <TitleScene
          onOpenCompendium={() => setShowCompendium(true)}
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
        <ConfigScene onClose={() => useGame.setState({ scene: useGame.getState().configReturn })} />
      )}
      {showCompendium && <CollectionPanel onClose={() => setShowCompendium(false)} />}

      {/* 全局设置按钮：合并「仙乐 / 配置工具」，常驻右上角（配置界面内隐藏避免嵌套）。
          按钮轮廓本身为「蛊虫」形（SVG 描边路径），中间保留原设置齿轮。*/}
      {scene !== 'config' && !showSettings && (
        <button className="settings-btn" aria-label="设置" onClick={() => setShowSettings(true)}>⚙</button>
      )}
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
        </div>
      </div>
    </div>
  );
}
