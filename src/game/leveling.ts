// 转数升级系统：经验、转数上限与节点经验奖励。
// 经验曲线调校目标：第一章打完约 3 转，最后一章约 9 转。

export const MAX_LEVEL = 9;

// 升入下一转所需经验（index = 当前转-1，即 EXP_TABLE[0] 为 1→2 所需）
export const EXP_TABLE: number[] = [60, 85, 115, 150, 195, 250, 320, 410];

export function expToNext(level: number): number {
  if (level >= MAX_LEVEL) return 0;
  return EXP_TABLE[level - 1];
}

// 不同节点提供的经验
export const EXP_REWARD = {
  battle: 18,
  elite: 35,
  boss: 50,
  event: 15,
} as const;
