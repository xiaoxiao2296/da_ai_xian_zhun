// 静态资源 URL 前缀工具。
// 根据当前 Vite base 拼接资源路径：
//   - dev / 默认构建：BASE_URL = '/'  → '/cards/x.png'
//   - portable 构建：  BASE_URL = './' → './cards/x.png'
// 一套代码在两种模式下都能正确加载 public/ 下的静态资源（file:// 下相对路径才可用）。
export function assetUrl(path: string): string {
  const base = (import.meta as any).env?.BASE_URL ?? '/';
  return base + path.replace(/^\/+/, '');
}
