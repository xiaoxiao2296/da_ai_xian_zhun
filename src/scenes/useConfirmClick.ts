import { useState } from 'react';

/**
 * 二次确认选择：首次点击选中（key），再次点击同一 key 才执行 action。
 * 用于奖励 / 商店 / 休整等场景，与战斗手牌的防误触逻辑一致。
 */
export function useConfirmClick() {
  const [selected, setSelected] = useState<string | null>(null);

  const pick = (key: string, action: () => void) => {
    if (selected === key) {
      action();
      setSelected(null);
    } else {
      setSelected(key);
    }
  };

  const clear = () => setSelected(null);

  return { selected, pick, clear };
}
