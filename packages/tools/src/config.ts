import type { ProxyOptions } from 'vite'

export const getTarget = () => {
  const PORT = process.env.PORT ?? 3001
  const TARGET_URL = process.env.TARGET_URL ?? 'http://localhost'
  return TARGET_URL + ':' + PORT
}

export const createProxyConfig = (options?: ProxyOptions): ProxyOptions => ({
  target: options?.target ?? getTarget(),
  changeOrigin: true,
  secure: false,
  ...options
})