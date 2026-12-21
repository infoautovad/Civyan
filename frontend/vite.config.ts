import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const proxy = {
  '/api': process.env.CIVYAN_E2E === '1' ? 'http://127.0.0.1:8011' : 'http://127.0.0.1:8000',
}

export default defineConfig(({ mode }) => ({
  plugins: [vue()],
  base: mode === 'pages' ? `${(process.env.PAGES_BASE_PATH ?? '').replace(/\/+$/, '')}/` : '/',
  build: { outDir: mode === 'pages' ? 'dist-pages' : 'dist' },
  ...(mode === 'pages' ? {} : { server: { proxy }, preview: { proxy } }),
}))
