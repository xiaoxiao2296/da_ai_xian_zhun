// 卡牌音效播放（HTMLAudioElement + Vite 资源映射）
// 用法：在卡牌定义里给 sfx 字段填音效文件名（如 'attack.mp3'），
// 并把对应文件放到 src/assets/sfx/ 目录下，战斗成功打出该牌时自动播放。

import { isMuted } from './bgm';

// 自动收集 src/assets/sfx 下的音频文件（放入即可用，键为文件名）
// 支持 mp3 / wav / ogg / m4a
// 注：import.meta.glob 仅在 Vite 构建/开发环境可用；在 Node/tsx 单测环境下
// 该调用不存在，用 try/catch 降级为空映射，避免测试崩溃。
let modules: Record<string, string> = {};
try {
  modules = import.meta.glob('../assets/sfx/*.{mp3,wav,ogg,m4a}', {
    eager: true,
    query: '?url',
    import: 'default',
  }) as Record<string, string>;
} catch {
  modules = {};
}

// 文件名 -> 资源 URL
const SFX_MAP: Record<string, string> = {};
for (const [path, url] of Object.entries(modules)) {
  const name = path.split('/').pop();
  if (name) SFX_MAP[name] = url;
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
