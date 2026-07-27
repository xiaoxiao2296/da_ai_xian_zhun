// =============================================================
// settings.ts —— 全局游戏初始化设置（配置工具「设置」标签编辑）
// -------------------------------------------------------------
//  · 初始牌组 startingDeck：卡牌 defId 列表（可重复，重复即多张）
//  · 初始至宝 startingRelics：至宝 id 列表
//  · 每回合抽牌数量 drawPerTurn：每回合（含战斗起手）抽几张，默认 5
//  · 突破奖励池 breakthroughRewards：每转数（1-10）在突破时可抽选的选项ID列表
//  · 经 settings.csv（key,value 形式）持久化，由 configLoader 加载/应用/导出。
// =============================================================

import { parseCsv, toCsv } from './csv';

export interface GameSettings {
  startingDeck: string[]; // 卡牌 defId 列表（可重复）
  startingRelics: string[]; // 至宝 id 列表
  drawPerTurn: number; // 每回合抽牌数量（含战斗起手），默认 5
  breakthroughRewards: Record<string, string[]>; // "1"→["perk_hp","perk_energy",…], 键为转数1-10
}

// 每一转突破奖励池（键为转数 1-10 字符串，值为可选项ID列表）
// 1-5转默认：6个通用突破；6-10转默认：全部通用+流派杀招+仙道杀招
const DEFAULT_BREAKTHROUGH: Record<string, string[]> = {
  '1': ['perk_hp', 'perk_energy', 'perk_power', 'perk_block', 'perk_draw', 'perk_heal'],
  '2': ['perk_hp', 'perk_energy', 'perk_power', 'perk_block', 'perk_draw', 'perk_heal'],
  '3': ['perk_hp', 'perk_energy', 'perk_power', 'perk_block', 'perk_draw', 'perk_heal'],
  '4': ['perk_hp', 'perk_energy', 'perk_power', 'perk_block', 'perk_draw', 'perk_heal'],
  '5': ['perk_hp', 'perk_energy', 'perk_power', 'perk_block', 'perk_draw', 'perk_heal'],
  '6': ['perk_hp', 'perk_energy', 'perk_power', 'perk_block', 'perk_draw', 'perk_heal',
    'km_lidao', 'km_zhidao', 'km_liandao', 'km_xuedao', 'km_shidao', 'km_bianhuadao',
    'wan_wo', 'ni_liu_he', 'luo_ying', 'zhao_zai', 'lei_shen_zi', 'wu_shuang', 'jian_mian', 'xing_lan'],
  '7': ['perk_hp', 'perk_energy', 'perk_power', 'perk_block', 'perk_draw', 'perk_heal',
    'km_lidao', 'km_zhidao', 'km_liandao', 'km_xuedao', 'km_shidao', 'km_bianhuadao',
    'wan_wo', 'ni_liu_he', 'luo_ying', 'zhao_zai', 'lei_shen_zi', 'wu_shuang', 'jian_mian', 'xing_lan'],
  '8': ['perk_hp', 'perk_energy', 'perk_power', 'perk_block', 'perk_draw', 'perk_heal',
    'km_lidao', 'km_zhidao', 'km_liandao', 'km_xuedao', 'km_shidao', 'km_bianhuadao',
    'wan_wo', 'ni_liu_he', 'luo_ying', 'zhao_zai', 'lei_shen_zi', 'wu_shuang', 'jian_mian', 'xing_lan'],
  '9': ['perk_hp', 'perk_energy', 'perk_power', 'perk_block', 'perk_draw', 'perk_heal',
    'km_lidao', 'km_zhidao', 'km_liandao', 'km_xuedao', 'km_shidao', 'km_bianhuadao',
    'wan_wo', 'ni_liu_he', 'luo_ying', 'zhao_zai', 'lei_shen_zi', 'wu_shuang', 'jian_mian', 'xing_lan'],
  '10': ['perk_hp', 'perk_energy', 'perk_power', 'perk_block', 'perk_draw', 'perk_heal',
    'km_lidao', 'km_zhidao', 'km_liandao', 'km_xuedao', 'km_shidao', 'km_bianhuadao',
    'wan_wo', 'ni_liu_he', 'luo_ying', 'zhao_zai', 'lei_shen_zi', 'wu_shuang', 'jian_mian', 'xing_lan'],
};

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
  breakthroughRewards: { ...DEFAULT_BREAKTHROUGH },
};

// 运行时当前设置（被配置工具修改，startGame / startCombat 读取）
export const SETTINGS: GameSettings = {
  startingDeck: [...DEFAULT_SETTINGS.startingDeck],
  startingRelics: [...DEFAULT_SETTINGS.startingRelics],
  drawPerTurn: DEFAULT_SETTINGS.drawPerTurn,
  breakthroughRewards: deepCopyBreakthrough(DEFAULT_BREAKTHROUGH),
};

function deepCopyBreakthrough(src: Record<string, string[]>): Record<string, string[]> {
  const copy: Record<string, string[]> = {};
  for (const k of Object.keys(src)) copy[k] = [...src[k]];
  return copy;
}

export function applySettings(s: GameSettings): void {
  SETTINGS.startingDeck = [...(s.startingDeck ?? [])];
  SETTINGS.startingRelics = [...(s.startingRelics ?? [])];
  SETTINGS.drawPerTurn =
    s.drawPerTurn != null && !Number.isNaN(s.drawPerTurn)
      ? s.drawPerTurn
      : DEFAULT_SETTINGS.drawPerTurn;
  SETTINGS.breakthroughRewards = deepCopyBreakthrough(
    s.breakthroughRewards ?? DEFAULT_BREAKTHROUGH
  );
}

// 取当前设置快照（供配置工具初始化编辑模型）
export function currentSettings(): GameSettings {
  return {
    startingDeck: [...SETTINGS.startingDeck],
    startingRelics: [...SETTINGS.startingRelics],
    drawPerTurn: SETTINGS.drawPerTurn,
    breakthroughRewards: deepCopyBreakthrough(SETTINGS.breakthroughRewards),
  };
}

// ===== settings.csv 编解码（key,value 形式，列表用 ; 分隔）=====
const LIST_SEP = ';';
const BREAKTHROUGH_LEVELS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];

export function settingsToCsv(s: GameSettings): string {
  const rows = [
    ['key', 'value'],
    ['startingDeck', s.startingDeck.join(LIST_SEP)],
    ['startingRelics', s.startingRelics.join(LIST_SEP)],
    ['drawPerTurn', String(s.drawPerTurn)],
  ];
  for (const level of BREAKTHROUGH_LEVELS) {
    const key = `breakthrough_${level}`;
    const ids = s.breakthroughRewards?.[level] ?? [];
    rows.push([key, ids.join(LIST_SEP)]);
  }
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
  const breakthroughRewards: Record<string, string[]> = {};
  for (const level of BREAKTHROUGH_LEVELS) {
    const key = `breakthrough_${level}`;
    const ids = list(map[key] ?? '');
    breakthroughRewards[level] = ids.length > 0 ? ids : [...(DEFAULT_BREAKTHROUGH[level] ?? [])];
  }
  applySettings({
    startingDeck: list(map['startingDeck'] ?? ''),
    startingRelics: list(map['startingRelics'] ?? ''),
    drawPerTurn: map['drawPerTurn'] ? Number(map['drawPerTurn']) || DEFAULT_SETTINGS.drawPerTurn : DEFAULT_SETTINGS.drawPerTurn,
    breakthroughRewards,
  });
}
