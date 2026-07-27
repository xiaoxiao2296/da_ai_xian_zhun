import { useCallback, useState } from 'react';

/**
 * 二次确认选择：首次点击选中（key），再次点击同一 key 才执行 action。
 * 点击场景空白区域取消选中（与战斗手牌逻辑一致）。
 * 用于奖励 / 商店 / 休整等场景。
 */
export function useConfirmClick() {
  const [selected, setSelected] = useState<string | null>(null);

  const pick = useCallback((key: string, action: () => void) => {
    if (selected === key) {
      action();
      setSelected(null);
    } else {
      setSelected(key);
    }
  }, [selected]);

  const clear = useCallback(() => setSelected(null), []);

  // 点击空白区域取消选中：与 BattleScene 的 handleBackgroundClick 逻辑一致
  const handleBackgroundClick = useCallback(
    (e: React.MouseEvent) => {
      if (selected === null) return;
      if ((e.target as HTMLElement).closest('.ink-card')) return;
      if ((e.target as HTMLElement).closest('.relic-card')) return;
      if ((e.target as HTMLElement).closest('.perk-card')) return;
      clear();
    },
    [selected, clear],
  );

  return { selected, pick, clear, handleBackgroundClick };
}
