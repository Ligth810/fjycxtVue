import fs from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
  server: {
    // host: '0.0.0.0',  //默认localhost，0.0.0.0监听所有IP地址
    // port: 5173,  //不用配置，默认端口为5173，如果5173端口被占用，会自动选择下一个可用端口
    // 本地开发启用 HTTPS，证书由 certs/ 下的自签名证书提供（含局域网 IP 的 SAN）
    https: {
      key: fs.readFileSync(fileURLToPath(new URL('./certs/local.key', import.meta.url))),
      cert: fs.readFileSync(fileURLToPath(new URL('./certs/local.crt', import.meta.url))),
    },
    proxy: {
      '/api': {//获取路径中的/api请求
        target: 'https://172.20.10.5:8083',
        // target: 'https://192.168.106.128:8083',
        changeOrigin: true,//修改源
        secure: false,//后端为自签名HTTPS证书时，跳过证书校验
        rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  }
})
