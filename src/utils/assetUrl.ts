// 静态资源 URL 前缀工具。
// 根据当前 Vite base 拼接资源路径：
//   - dev / 默认构建：BASE_URL = '/'  → '/cards/x.png'
//   - portable 构建：  BASE_URL = './' → './cards/x.png'
// 一套代码在两种模式下都能正确加载 public/ 下的静态资源（file:// 下相对路径才可用）。
export function assetUrl(path: string): string {
  const base = (import.meta as any).env?.BASE_URL ?? '/';
  return base + path.replace(/^\/+/, '');
}

// 卡面 webp 等图片较大，首次进入战斗逐个拉取会有肉眼可见的加载延迟。
// 这里在进入战斗前用 new Image() 提前把牌组涉及的卡面图拉进浏览器缓存，
// 战斗画面里的立绘即可秒开（只慢首次，之后命中缓存）。
export function preloadImages(paths: Array<string | undefined | null>): void {
  // 预加载属于 UI 优化；Node 测试或 SSR 环境没有 Image 时直接跳过。
  if (typeof Image === 'undefined') return;
  const seen = new Set<string>();
  for (const p of paths) {
    if (!p) continue;
    const url = p.startsWith('/') || p.startsWith('./') || /^https?:/.test(p) ? p : assetUrl(p);
    if (seen.has(url)) continue;
    seen.add(url);
    const img = new Image();
    img.src = url;
  }
}
