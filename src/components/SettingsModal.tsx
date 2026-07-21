import { useState, useEffect, useRef } from 'react';
import { useGame } from '../store/gameStore';
import { startBgm, toggleMute, isMuted } from '../audio/bgm';
import { useDragScroll } from '../hooks/useDragScroll';

interface Props {
  onClose: () => void;
}

// 设置面板：将「仙乐（背景音乐）/ 配置工具」合并于此。
export default function SettingsModal({ onClose }: Props) {
  const scene = useGame((s) => s.scene);
  const openConfig = useGame((s) => s.openConfig);
  const cardShake = useGame((s) => s.cardShake);
  const setCardShake = useGame((s) => s.setCardShake);
  const restartBattle = useGame((s) => s.restartBattle);
  const restartGame = useGame((s) => s.restartGame);
  const combat = useGame((s) => s.combat);

  const [bgmOn, setBgmOn] = useState(!isMuted());
  const bodyRef = useRef<HTMLDivElement>(null);
  useDragScroll(bodyRef);

  // 设置面板打开时锁定背景滚动（设备框内无实际滚动，这里仅作防御）
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const toggleBgm = () => {
    const next = !bgmOn;
    startBgm(); // 确保音频上下文已创建（首次交互后才会真正出声）
    if (next) {
      if (isMuted()) toggleMute();   // 取消静音 → 开
    } else {
      if (!isMuted()) toggleMute();  // 静音 → 关
    }
    setBgmOn(next);
  };

  const onOpenConfig = () => {
    onClose();      // 关闭设置面板
    openConfig();   // 进入配置工具（gameStore 记录返回场景）
  };

  return (
    <>
      <div className="collection-overlay" onClick={onClose}>
        <div className="collection-modal settings-modal" onClick={(e) => e.stopPropagation()}>
          <div className="collection-head">
            <div className="collection-title">设置</div>
            <button className="collection-close" onClick={onClose}>✕</button>
          </div>
          <div className="collection-body settings-body" ref={bodyRef}>
            <div className="settings-row">
              <span className="settings-label">仙乐（背景音乐）</span>
              <button
                className={`settings-toggle${bgmOn ? ' on' : ''}`}
                onClick={toggleBgm}
              >
                {bgmOn ? '开' : '关'}
              </button>
            </div>

            <div className="settings-row">
              <span className="settings-label">选中卡牌抖动</span>
              <button
                className={`settings-toggle${cardShake ? ' on' : ''}`}
                onClick={() => setCardShake(!cardShake)}
              >
                {cardShake ? '开' : '关'}
              </button>
            </div>

            {combat && (
              <div className="settings-row">
                <span className="settings-label">本场重开</span>
                <button
                  className="settings-action"
                  onClick={() => { restartBattle(); onClose(); }}
                >
                  重新战斗
                </button>
              </div>
            )}

            <div className="settings-row">
              <span className="settings-label">本局重开</span>
              <button
                className="settings-action"
                onClick={() => { restartGame(); onClose(); }}
              >
                放弃进度
              </button>
            </div>

            <div className="settings-row">
              <span className="settings-label">配置工具</span>
              <button className="settings-action" onClick={onOpenConfig}>
                打开配置工具
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
