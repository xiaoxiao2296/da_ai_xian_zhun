import { useState } from 'react';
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

  return (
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
  );
}
