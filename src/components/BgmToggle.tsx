import { useEffect, useState } from 'react';
import { startBgm, toggleMute, isMuted } from '../audio/bgm';

// 右上角 BGM 开关：首次用户交互后启动（规避浏览器自动播放限制）
export default function BgmToggle() {
  const [muted, setMuted] = useState(isMuted());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const kick = () => {
      if (!ready) {
        startBgm();
        setReady(true);
      }
      window.removeEventListener('pointerdown', kick);
      window.removeEventListener('keydown', kick);
    };
    window.addEventListener('pointerdown', kick);
    window.addEventListener('keydown', kick);
    return () => {
      window.removeEventListener('pointerdown', kick);
      window.removeEventListener('keydown', kick);
    };
  }, [ready]);

  const onToggle = () => {
    if (!ready) {
      startBgm();
      setReady(true);
    }
    setMuted(toggleMute());
  };

  return (
    <button className="bgm-toggle" onClick={onToggle} title="背景音乐开关">
      {muted ? '🔇' : '🎵'}
      <span className="bgm-label">{muted ? '乐止' : '仙乐'}</span>
    </button>
  );
}
