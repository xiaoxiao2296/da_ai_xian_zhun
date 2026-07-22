import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// portable 模式：把 JS/CSS 内联进单个 index.html，资源用相对路径，产物输出 release/，
// 可在其它设备双击 index.html 直接运行（无需 Node/服务器）。默认模式行为不变。
export default defineConfig(({ mode }) => {
  const portable = mode === 'portable';
  return {
    base: portable ? './' : '/',
    plugins: portable
      ? [react(), viteSingleFile()]
      : [react()],
    build: portable
      ? { outDir: 'release', assetsInlineLimit: 100000000 }
      : {},
    server: {
      host: true,
      port: 5173,
      watch: {
        // 排除不参与前端构建的目录，避免监听被占用/锁定的文件导致 Vite 崩溃退出
        ignored: ['**/dist/**', '**/node_modules/**', '**/release/**'],
      },
    },
  };
});
