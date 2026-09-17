import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import basicSsl from '@vitejs/plugin-basic-ssl'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    // vueDevTools(),
    basicSsl(),// 开发服务器启用 HTTPS（自签名证书，浏览器首次访问需手动信任）
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
  server: {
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
