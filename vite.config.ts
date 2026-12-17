import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // 生产构建产物部署在后端 public/dist 下，资源路径需带上 /dist/ 前缀；
  // 开发模式保持根路径，避免影响本地热更新。
  base: command === 'build' ? '/dist/' : '/',
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '192.168.10.6',
    port: 5180,
    open: false,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000/',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://127.0.0.1:8000/',
        changeOrigin: true,
      },
      // 私有原图的动态水印访问链接：上传接口返回 /image/...，开发环境需转发到后端
      '/image': {
        target: 'http://127.0.0.1:8000/',
        changeOrigin: true,
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 1600,
  },
}));
