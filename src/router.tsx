import { createRouter as createTanStackRouter } from '@tanstack/react-router'
import { rootTree } from './routeTree.gen'

// App-level wrapper to handle SSR hydration
export function createRouter() {
  return createTanStackRouter({
    routeTree: rootTree,
  })
}

export type Router = ReturnType<typeof createRouter>
