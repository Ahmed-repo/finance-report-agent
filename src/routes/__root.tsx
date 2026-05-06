import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import { RouterProvider } from '@tanstack/react-router'
import { TanStackStartDevOverlay } from '@tanstack/react-start'
import { ReactNode } from 'react'
import '../styles.css'

export const Route = createRootRouteWithContext<{
  document: ReactNode
}>()({
  component: RootComponent,
})

function RootComponent() {
  return (
    <>
      <Outlet />
      <TanStackStartDevOverlay />
    </>
  )
}
