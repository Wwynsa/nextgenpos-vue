import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // 后端 mis-server 没有配置 context-path，接口前缀就是 /api，因此这里不需要 rewrite
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.spec.ts'],
    clearMocks: true,
    setupFiles: ['src/test/setup.ts'],
    server: {
      deps: {
        /**
         * 只在测试里需要：element-plus 依赖的 async-validator 在它的 package.json 里
         * 用 module 字段指向 dist-web/index.js，但没有声明 "type": "module"。
         * 如果让 Node 原生加载 element-plus，`import AsyncValidator from 'async-validator'`
         * 拿到的会是 { default: AsyncValidator }，element-plus 内部
         * `new AsyncValidator(...)` 就会抛 "AsyncValidator is not a constructor"，
         * 且这个异常被 el-form 吞掉，表现为「表单校验静默失效、空表单也能提交」。
         * 浏览器里 Vite 会用 esbuild 预处理依赖，不会踩到这个问题。
         * 让 Vitest 也用 Vite 转换 element-plus，测试环境的行为就和浏览器一致了。
         */
        inline: ['element-plus'],
      },
    },
  },
})
