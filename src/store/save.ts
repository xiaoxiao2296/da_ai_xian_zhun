import type { Card, GameEvent, GameMap, MapNode, Player, Relic, LevelUpHistoryEntry } from '../game/types';
import type { Scene } from './storeTypes';

// 存档模块只负责快照序列化与 localStorage 存取，不依赖 Zustand 实例。
export const SAVE_KEY = 'daaixianzun.save.v1';

export interface SaveSnapshot {
  version: number;
  scene: Scene;
  map: GameMap | null;
  player: Player;
  currentNode: MapNode | null;
  committedBattleNode: string | null;
  rewardCards: Card[];
  rewardRelic: Relic | null;
  yuanGain: number;
  currentEvent: GameEvent | null;
  chapter: number;
  immortalTaken: string[];
  killerTaken: string[];
  relicsTaken: string[];
  resultWin: boolean;
  isFinalWin: boolean;
  hiddenAvailable: boolean;
  log: string;
  levelUpHistory: LevelUpHistoryEntry[];
}

export interface SaveStateInput {
  scene: Scene;
  map: GameMap | null;
  player: Player;
  currentNode: MapNode | null;
  committedBattleNode: string | null;
  rewardCards: Card[];
  rewardRelic: Relic | null;
  yuanGain: number;
  currentEvent: GameEvent | null;
  chapter: number;
  immortalTaken: string[];
  killerTaken: string[];
  relicsTaken: string[];
  resultWin: boolean;
  isFinalWin: boolean;
  hiddenAvailable: boolean;
  log: string;
}

export function buildSnapshot(state: SaveStateInput): SaveSnapshot {
  return {
    version: 1,
    scene: state.scene,
    map: state.map,
    player: state.player,
    currentNode: state.currentNode,
    committedBattleNode: state.committedBattleNode,
    rewardCards: state.rewardCards,
    rewardRelic: state.rewardRelic,
    yuanGain: state.yuanGain,
    currentEvent: state.currentEvent,
    chapter: state.chapter,
    immortalTaken: state.immortalTaken,
    killerTaken: state.killerTaken,
    relicsTaken: state.relicsTaken,
    resultWin: state.resultWin,
    isFinalWin: state.isFinalWin,
    hiddenAvailable: state.hiddenAvailable,
    log: state.log,
    levelUpHistory: state.player.levelUpHistory ?? [],
  };
}

export function saveGameState(state: SaveStateInput): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(buildSnapshot(state)));
  } catch (e) {
    console.warn('[存档] 写入失败', e);
  }
}

export function loadSavedState(): SaveSnapshot | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as SaveSnapshot;
    if (!data || data.version !== 1) return null;
    return data;
  } catch {
    return null;
  }
}

export function clearSavedState(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // 隐私模式或配额已满时不阻断游戏。
  }
}
