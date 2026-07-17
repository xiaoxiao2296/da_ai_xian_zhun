// 卡牌音效播放（HTMLAudioElement）
// 用法：在卡牌定义里给 sfx 字段填音效文件名（如 'chun_qiu_chan.mp3'），
// 并把对应文件放到 public/audio/ 目录下，战斗成功打出该牌时自动播放。
// 所有静态资源统一收敛在 public/ 下，按 audio/ backgrounds/ cards/ portraits/ data/ 分类。

import { isMuted } from './bgm';

// 音频文件统一放在 public/audio/ 下，按文件名引用（键为文件名）。
// 新增音效：把文件放入 public/audio/ 并在此清单登记即可（public 目录为静态服务，
// 无法用 import.meta.glob 在构建期自动收集，故用显式清单 + /audio/ 路径构造）。
const SFX_BASE = '/audio/';
const KNOWN_SFX = ['chun_qiu_chan.mp3', 'ding_xian_you.mp3'];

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
