import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    watch: {
      // 排除不参与前端构建的目录，避免监听被占用/锁定的文件导致 Vite 崩溃退出
      ignored: ['**/dist/**', '**/node_modules/**', '**/public/data/**'],
    },
  },
});
