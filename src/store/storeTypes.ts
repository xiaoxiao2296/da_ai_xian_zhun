// Zustand 游戏场景类型独立存放，避免存档等辅助模块依赖具体 store 实例。
export type Scene =
  | 'title'
  | 'map'
  | 'battle'
  | 'reward'
  | 'event'
  | 'shop'
  | 'rest'
  | 'result'
  | 'config'
  | 'levelup';
