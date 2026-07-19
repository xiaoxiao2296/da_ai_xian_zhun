// =============================================================
// configLoader.ts —— 运行时配置加载 / 应用 / 导出
// -------------------------------------------------------------
//  · 应用启动时尝试从 public/data/*.csv 读取外部配置，覆盖内置默认；
//  · 图形化配置工具（ConfigScene）调用本模块的序列化/应用函数，
//    实现「改表即改游戏参数」，并可导出 CSV 文件持久化。
// =============================================================

import { CARD_DEFS } from './cards';
import { RELIC_DEFS } from './relics';
import {
  parseCsv,
  toCsv,
  cardDefToRow,
  rowToCardDef,
  relicToRow,
  rowToRelic,
  CARD_FIELDS,
  RELIC_FIELDS,
} from './csv';
import { applySettingsCsv, settingsToCsv, currentSettings } from './settings';
import type { CardDef, Relic } from '../game/types';

// 兼容 Node（genConfig 脚本）与浏览器：BASE_URL 仅浏览器存在
const BASE = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
const CARD_URL = `${BASE}data/cards.csv`;
const RELIC_URL = `${BASE}data/relics.csv`;
const SETTINGS_URL = `${BASE}data/settings.csv`;

// 打包内置的 CSV（始终可用）：作为 dev/生产环境未正确托管 public/data 时的回退源。
// dev 下编辑 public/data/*.csv，Vite 会通过 HMR 重新加载这些 ?raw 模块（整页刷新），
// 从而让改动即时生效，无需手动重启服务。
import cardsCsvBundled from '../../public/data/cards.csv?raw';
import relicsCsvBundled from '../../public/data/relics.csv?raw';
import settingsCsvBundled from '../../public/data/settings.csv?raw';

async function safeFetch(url: string): Promise<string | null> {
  try {
    // cache:'no-store' 强制每次向服务器取最新，避免浏览器缓存 public/data/*.csv
    // 导致运行时 CARD_DEFS 被旧配置覆盖（表现为图鉴/战斗用旧数据，而配置工具因 HMR 显示新）。
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    const text = await res.text();
    // 若 dev 服务器未正确托管 public/data，会返回 index.html；这种「伪成功」要丢弃，
    // 否则 applyXxxCsv 解析出一堆无效数据，反而把内置默认清空。
    if (text.charCodeAt(0) === 0xfeff) return text; // 带 BOM 的合法 CSV
    if (text.trimStart().startsWith('<')) return null; // 返回的是 HTML，丢弃
    if (text.trim().length === 0) return null;
    return text;
  } catch {
    return null; // 文件不存在时回退内置默认
  }
}

// 启动加载：优先用外部 CSV 覆盖内置默认；外部不可用（如 dev 未托管 public/data）时
// 回退到打包的 CSV 资源，保证配置工具/游戏始终能读到最新编辑结果。
export async function loadConfigFromFiles(): Promise<void> {
  try {
    const [c, r, s] = await Promise.all([
      safeFetch(CARD_URL),
      safeFetch(RELIC_URL),
      safeFetch(SETTINGS_URL),
    ]);
    if (c != null) applyCardsCsv(c);
    else if (cardsCsvBundled) applyCardsCsv(cardsCsvBundled);
    if (r != null) applyRelicsCsv(r);
    else if (relicsCsvBundled) applyRelicsCsv(relicsCsvBundled);
    if (s != null) applySettingsCsv(s);
    else if (settingsCsvBundled) applySettingsCsv(settingsCsvBundled);
  } catch (e) {
    console.warn('[config] 加载外部配置失败，使用内置默认：', e);
  }
}

// 把解析后的 CSV 文本应用进 CARD_DEFS（原地修改，保持引用不变）
// 关键：先解析到临时表，全部成功后才替换，避免中途抛错把注册表清空
export function applyCardsCsv(text: string): void {
  const rows = parseCsv(text);
  if (rows.length < 2) return;
  const idx = new Map(rows[0].map((h, i) => [h.trim(), i]));
  const next: Record<string, CardDef> = {};
  for (let i = 1; i < rows.length; i++) {
    const def = rowToCardDef(rows[i], idx);
    if (def && def.defId) next[def.defId] = def;
  }
  if (Object.keys(next).length === 0) return; // 解析结果为空时不覆盖，保留现有数据
  for (const k of Object.keys(CARD_DEFS)) delete CARD_DEFS[k];
  Object.assign(CARD_DEFS, next);
}

export function applyRelicsCsv(text: string): void {
  const rows = parseCsv(text);
  if (rows.length < 2) return;
  const idx = new Map(rows[0].map((h, i) => [h.trim(), i]));
  const next: Record<string, Relic> = {};
  for (let i = 1; i < rows.length; i++) {
    const rel = rowToRelic(rows[i], idx);
    if (rel && rel.id) next[rel.id] = rel;
  }
  if (Object.keys(next).length === 0) return; // 解析结果为空时不覆盖，保留现有数据
  for (const k of Object.keys(RELIC_DEFS)) delete RELIC_DEFS[k];
  Object.assign(RELIC_DEFS, next);
}

// 序列化：把当前/给定对象数组导出为 CSV 文本（供下载/保存）
export function cardsToCsv(defs: CardDef[]): string {
  const rows = [CARD_FIELDS.map((f) => f.label), ...defs.map((c) => cardDefToRow(c))];
  // 加 UTF-8 BOM，保证 Excel / WPS 用正确编码打开中文不乱码
  return '\uFEFF' + toCsv(rows);
}

export function relicsToCsv(relics: Relic[]): string {
  const rows = [RELIC_FIELDS.map((f) => f.label), ...relics.map((r) => relicToRow(r))];
  return '\uFEFF' + toCsv(rows);
}

// 取当前注册表快照（供配置工具初始化编辑模型）
export function currentCards(): CardDef[] {
  return Object.values(CARD_DEFS).map((d) => ({ ...d }));
}

export function currentRelics(): Relic[] {
  return Object.values(RELIC_DEFS).map((d) => ({ ...d }));
}

// 设置（初始牌组 / 初始至宝 / 每回合抽牌数）
export { applySettingsCsv, settingsToCsv, currentSettings } from './settings';
