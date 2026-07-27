// 转数升级系统：经验、转数上限与节点经验奖励。
// 经验曲线调校目标：起始 0 转，第一章打完约 3 转，第七章中后期约 10 转。

export const MAX_LEVEL = 10;

// 升入下一转所需经验（index = 当前转，即 EXP_TABLE[0] 为 0→1 所需）
export const EXP_TABLE: number[] = [50, 55, 60, 70, 85, 110, 145, 190, 240, 300];

export function expToNext(level: number): number {
  if (level >= MAX_LEVEL) return 0;
  return EXP_TABLE[level];
}

// 不同节点提供的经验
export const EXP_REWARD = {
  battle: 20,
  elite: 38,
  boss: 55,
  event: 16,
} as const;
