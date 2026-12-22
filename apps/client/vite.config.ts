import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { profiles } from '../profiles/api.mjs'
export default defineConfig({
  base: './',
  plugins: [
    vue(),
    {
      name: 'loima-profiles',
      configureServer(server) {
        server.middlewares.use(profiles())
      },
      configurePreviewServer(server) {
        server.middlewares.use(profiles())
      },
    },
  ],
})
