import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

export const registerFn = createServerFn()
  .inputValidator(
    z.object({
      username: z.string().min(3).max(50),
      password: z.string().min(6).max(100),
    }),
  )
  .handler(async ({ data }) => {
    const { register } = await import('./auth.server')
    return register(data)
  })

export const loginFn = createServerFn()
  .inputValidator(
    z.object({
      username: z.string(),
      password: z.string(),
    }),
  )
  .handler(async ({ data }) => {
    const { login } = await import('./auth.server')
    return login(data)
  })

export const logoutFn = createServerFn().handler(async () => {
  const { logout } = await import('./auth.server')
  return logout()
})

export const getSessionFn = createServerFn().handler(async () => {
  const { getSession } = await import('./auth.server')
  return getSession()
})
