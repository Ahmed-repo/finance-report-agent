import { defineConfig } from 'vite'
import { reactRouterPlugin } from '@tanstack/react-start/plugin'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  plugins: [reactRouterPlugin(), tsconfigPaths()],
})
