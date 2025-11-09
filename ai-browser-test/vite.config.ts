import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig(({ mode }) => {
  // 加载环境变量
  const env = loadEnv(mode, process.cwd(), '');
  
  return {
    plugins: [vue()],
    
    // 路径别名
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta ? import.meta.url : new URL(import.meta.url)))
      }
    },
    
    // 开发服务器配置
    server: {
      port: 3000,
      open: true,
      host: true,
      cors: true,
      hmr: {
        overlay: false, // 禁用错误覆盖层
      },
      // 禁用热重载时的控制台清除
      watch: {
        usePolling: false,
      },
    },
    
    // 构建配置
    build: {
      outDir: 'dist',
      assetsDir: 'assets',
      sourcemap: env.NODE_ENV === 'development',
      minify: env.NODE_ENV === 'production' ? 'terser' : false,
      target: 'es2015',
      rollupOptions: {
        output: {
          // 代码分割
          manualChunks: {
            vendor: ['vue'],
            ai: ['./src/services/aiService'],
            mcp: ['./src/services/mcpService'],
            utils: ['./src/utils/logger', './src/utils/errorHandler', './src/utils/storage'],
            config: ['./src/config/env', './src/stores/config'],
            types: ['./src/types/common', './src/types/testing', './src/types/ai', './src/types/api'],
          },
          // 文件名格式
          chunkFileNames: (chunkInfo) => {
            const facadeModuleId = chunkInfo.facadeModuleId ? chunkInfo.facadeModuleId.split('/').pop().replace('.vue', '') : 'chunk';
            return `js/${facadeModuleId}-[hash].js`;
          },
          assetFileNames: (assetInfo) => {
            const extType = assetInfo.name.split('.').at(1);
            if (/\.(png|jpe?g|gif|svg)$/i.test(assetInfo.name)) {
              return `images/[name]-[hash][extname]`;
            }
            if (/\.(woff2?|eot|ttf|otf)$/i.test(assetInfo.name)) {
              return `fonts/[name]-[hash][extname]`;
            }
            return `${extType}/[name]-[hash][extname]`;
          },
        },
      },
      // 构建时压缩
      terserOptions: env.NODE_ENV === 'production' ? {
        compress: {
          drop_console: true,
          drop_debugger: true,
        },
      } : undefined,
      // 块大小警告阈值
      chunkSizeWarningLimit: 1000,
    },
    
    // 预处理器配置
    css: {
      devSourcemap: env.NODE_ENV === 'development',
    },
    
    // 优化配置
    optimizeDeps: {
      include: [
        'vue',
        'pinia',
      ],
    },
    
    // 环境变量定义
    define: {
      __APP_VERSION__: JSON.stringify(process.env.npm_package_version || '1.0.0'),
      __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
      __NODE_ENV__: JSON.stringify(mode),
    },
    
    // 预览配置
    preview: {
      port: 3001,
      host: true,
    },
  };
});