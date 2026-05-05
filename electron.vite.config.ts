import { resolve } from 'path'
import { defineConfig } from 'electron-vite'
import UnoCSS from 'unocss/vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { TDesignResolver } from '@tdesign-vue-next/auto-import-resolver'

export default defineConfig({
  main: {
    resolve: {
      alias: {
        $: resolve('src/main'),
        '@common': resolve('src/common')
      }
    },
    build: {
      rollupOptions: {
        external: ['better-sqlite3']
      }
    }
  },
  preload: {
    resolve: {
      alias: {
        '~': resolve('src/preload'),
        '@common': resolve('src/common')
      }
    }
  },
  renderer: {
    plugins: [
      vue({
        template: {
          compilerOptions: {
            // 忽略所有带连字符的标签（常见于 Web Components）
            isCustomElement: (tag) => tag === 'webview'
            // 或者更精确地匹配，例如只忽略 ion- 开头的：
            // isCustomElement: (tag) => tag.startsWith('ion-')
          }
        }
      }),
      vueJsx(),
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      AutoImport({
        resolvers: [
          TDesignResolver({
            library: 'vue-next'
          })
        ],
        imports: ['vue', '@vueuse/core', 'vue-router'],
        eslintrc: {
          enabled: true
        }
      }),
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      Components({
        resolvers: [
          TDesignResolver({
            library: 'vue-next'
          })
        ]
      }),
      UnoCSS()
    ],
    // prevent vite from obscuring rust errors
    clearScreen: false,
    resolve: {
      alias: {
        '@': resolve('src/renderer/src'),
        '@common': resolve('src/common')
      }
    }
  }
})
