// =============================================================
// settings.ts —— 全局游戏初始化设置（配置工具「设置」标签编辑）
// -------------------------------------------------------------
//  · 初始牌组 startingDeck：卡牌 defId 列表（可重复，重复即多张）
//  · 初始至宝 startingRelics：至宝 id 列表
//  · 每回合抽牌数量 drawPerTurn：每回合（含战斗起手）抽几张，默认 5
//  · 经 settings.csv（key,value 形式）持久化，由 configLoader 加载/应用/导出。
// =============================================================

import { parseCsv, toCsv } from './csv';

export interface GameSettings {
  startingDeck: string[]; // 卡牌 defId 列表（可重复）
  startingRelics: string[]; // 至宝 id 列表
  drawPerTurn: number; // 每回合抽牌数量（含战斗起手），默认 5
}

// 默认与现有游戏一致：4 打击 + 4 防御 + 2 过牌 + 仙蛊【春秋蝉】
export const DEFAULT_SETTINGS: GameSettings = {
  startingDeck: [
    'bai_shi', 'bai_shi', 'bai_shi', 'bai_shi',
    'fan_tie', 'fan_tie', 'fan_tie', 'fan_tie',
    'suan_ji', 'suan_ji',
    'chun_qiu_chan',
  ],
  startingRelics: [],
  drawPerTurn: 5,
};

// 运行时当前设置（被配置工具修改，startGame / startCombat 读取）
export const SETTINGS: GameSettings = {
  startingDeck: [...DEFAULT_SETTINGS.startingDeck],
  startingRelics: [...DEFAULT_SETTINGS.startingRelics],
  drawPerTurn: DEFAULT_SETTINGS.drawPerTurn,
};

export function applySettings(s: GameSettings): void {
  SETTINGS.startingDeck = [...(s.startingDeck ?? [])];
  SETTINGS.startingRelics = [...(s.startingRelics ?? [])];
  SETTINGS.drawPerTurn =
    s.drawPerTurn != null && !Number.isNaN(s.drawPerTurn)
      ? s.drawPerTurn
      : DEFAULT_SETTINGS.drawPerTurn;
}

// 取当前设置快照（供配置工具初始化编辑模型）
export function currentSettings(): GameSettings {
  return {
    startingDeck: [...SETTINGS.startingDeck],
    startingRelics: [...SETTINGS.startingRelics],
    drawPerTurn: SETTINGS.drawPerTurn,
  };
}

// ===== settings.csv 编解码（key,value 形式，列表用 ; 分隔）=====
const LIST_SEP = ';';

export function settingsToCsv(s: GameSettings): string {
  const rows = [
    ['key', 'value'],
    ['startingDeck', s.startingDeck.join(LIST_SEP)],
    ['startingRelics', s.startingRelics.join(LIST_SEP)],
    ['drawPerTurn', String(s.drawPerTurn)],
  ];
  // 加 UTF-8 BOM，保证 Excel / WPS 用正确编码打开中文不乱码
  return '﻿' + toCsv(rows);
}

export function applySettingsCsv(text: string): void {
  const rows = parseCsv(text);
  if (rows.length < 2) return;
  const map: Record<string, string> = {};
  for (let i = 1; i < rows.length; i++) {
    const k = (rows[i][0] ?? '').trim();
    const v = (rows[i][1] ?? '').trim();
    if (k) map[k] = v;
  }
  const list = (v: string) => v.split(LIST_SEP).map((x) => x.trim()).filter(Boolean);
  applySettings({
    startingDeck: list(map['startingDeck'] ?? ''),
    startingRelics: list(map['startingRelics'] ?? ''),
    drawPerTurn: map['drawPerTurn'] ? Number(map['drawPerTurn']) || DEFAULT_SETTINGS.drawPerTurn : DEFAULT_SETTINGS.drawPerTurn,
  });
}
