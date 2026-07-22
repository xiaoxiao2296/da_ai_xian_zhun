// 卡牌音效播放（HTMLAudioElement）
// 用法：在卡牌定义里给 sfx 字段填音效文件名（如 'chun_qiu_chan.mp3'），
// 并把对应文件放到 public/audio/ 目录下，战斗成功打出该牌时自动播放。
// 所有静态资源统一收敛在 public/ 下，按 audio/ backgrounds/ cards/ portraits/ data/ 分类。

import { isMuted } from './bgm';
import { assetUrl } from '../utils/assetUrl';
import type { Card, CardEffect, EffectType } from '../game/types';

// 音频文件统一放在 public/audio/ 下，按文件名引用（键为文件名）。
// 新增音效：把文件放入 public/audio/ 并在此清单登记即可（public 目录为静态服务，
// 无法用 import.meta.glob 在构建期自动收集，故用显式清单 + /audio/ 路径构造）。
const SFX_BASE = assetUrl('audio/');
const KNOWN_SFX = [
  'chun_qiu_chan.mp3', // 春秋蝉（专属，保持不变）
  'ding_xian_you.mp3', // 定仙游（专属，保持不变）
  'gong_ji.mp3',       // 攻击类
  'fang_yu.mp3',       // 真气防御类
  'hui_fu.mp3',        // 回真元 / 治疗 / 增益类
  'start.mp3',         // 主界面进入游戏
  'end.mp3',           // 游戏失败 / 重开本场 / 重开本局
];

// 文件名 -> 资源 URL
const SFX_MAP: Record<string, string> = {};
for (const name of KNOWN_SFX) {
  SFX_MAP[name] = SFX_BASE + name;
}

// 预加载缓存：每个音效保留一个基准 Audio 用于克隆
const cache: Record<string, HTMLAudioElement> = {};

// 音效总开关（独立于 BGM，但默认跟随全局静音）
let sfxMuted = false;

export function setSfxMuted(v: boolean) {
  sfxMuted = v;
}

export function isSfxMuted() {
  return sfxMuted;
}

// 是否存在该音效文件（可用于 UI 判断）
export function hasSfx(file?: string): boolean {
  return !!file && !!SFX_MAP[file];
}

// 播放指定音效文件；未找到文件或处于静音时静默跳过
export function playSfx(file?: string, volume = 0.6): void {
  if (!file) return;
  if (sfxMuted || isMuted()) return;
  const url = SFX_MAP[file];
  if (!url) return; // 未提供对应音效文件时不报错，静默跳过
  try {
    let base = cache[file];
    if (!base) {
      base = new Audio(url);
      base.preload = 'auto';
      cache[file] = base;
    }
    // 克隆播放，支持快速连续触发（同一音效重叠播放）
    const node = base.cloneNode(true) as HTMLAudioElement;
    node.volume = Math.max(0, Math.min(1, volume));
    void node.play().catch(() => {
      /* 浏览器自动播放策略等原因导致的失败，忽略 */
    });
  } catch {
    /* 播放异常忽略，不影响战斗流程 */
  }
}

// ===== 按卡牌类别自动选择音效 =====
// 攻击类（含直接伤害 / 中毒 / 流血 / 虚弱 / 易伤 / 自伤 / 重演）-> gong_ji.mp3
// 真气防御类（获得真气护盾）-> fang_yu.mp3
// 回真元 / 治疗 / 增益类（回血 / 真元 / 攻击增益 / 力量 / 抽牌 / 再生）-> hui_fu.mp3
// 定仙游、春秋蝉等已显式设置专属音效的牌保持不变（直接采用其 sfx）。
const ATTACK_EFFECTS = new Set<EffectType>([
  'attack', 'poison', 'bleed', 'weaken', 'vulnerable', 'selfDamage', 'replayPlayed',
]);
const DEFEND_EFFECTS = new Set<EffectType>(['defend']);
const SUPPORT_EFFECTS = new Set<EffectType>([
  'heal', 'gainEnergy', 'buff', 'power', 'draw', 'guard',
]);

function isOffensive(e: CardEffect): boolean {
  if (!ATTACK_EFFECTS.has(e.type)) return false;
  // attack 效果若数值为 0（如天机蛊占位）不计入攻击音效
  if (e.type === 'attack') return (e.value ?? 0) > 0;
  return true;
}

// 返回某张牌应播放的音效文件名；无匹配则返回 undefined（静默跳过）
export function cardSfx(card?: Card): string | undefined {
  if (!card) return undefined;
  // 显式设置的专属 / 自定义音效（定仙游、春秋蝉、配置工具自定义等）优先；
  // 仅忽略历史上的 attack.mp3 / defend.mp3 占位（未登记，走下方分类）。
  if (card.sfx && card.sfx !== 'attack.mp3' && card.sfx !== 'defend.mp3' && SFX_MAP[card.sfx]) {
    return card.sfx;
  }
  const effs = card.effects ?? [];
  if (effs.some(isOffensive)) return 'gong_ji.mp3';
  if (effs.some((e) => DEFEND_EFFECTS.has(e.type))) return 'fang_yu.mp3';
  if (effs.some((e) => SUPPORT_EFFECTS.has(e.type))) return 'hui_fu.mp3';
  return undefined;
}

// 打出卡牌时按类别播放对应音效
export function playCardSfx(card?: Card): void {
  playSfx(cardSfx(card));
}
