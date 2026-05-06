import {
  createStartHandler,
  StartHandler,
} from '@tanstack/react-start/server'
import { getRouterManifest } from '@tanstack/react-start/router-manifest'
import { createRouter } from './router'

export const createHandler = ((): StartHandler => {
  return async (request) => {
    const router = createRouter()
    const handler = createStartHandler({
      createRouter,
      getRouterManifest,
    })
    return handler(request)
  }
})()
