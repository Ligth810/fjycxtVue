import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    // vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
  server: {
  host: '172.20.10.5', //localhost
  port: 5173,        // 可选，默认就是 5173
    proxy: {
      '/api': {//获取路径中的/api请求
          target:'https://172.20.10.5:8083',
          changeOrigin:true,//修改源
          secure:false,//后端为自签名HTTPS证书时，跳过证书校验
          rewrite:(path)=>path.replace(/^\/api/,'')
      }
    }
  }
})
