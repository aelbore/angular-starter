
import { join } from 'node:path'
import { swcPlugin, type CreateFilter } from 'qoi-cli'
import type { PluginOption, ProxyOptions } from 'vite'

import angular from '@analogjs/vite-plugin-angular'
import { createAngularFilter, createElementFilter } from './filter'
import { createProxyConfig } from './config'

export const AngularPlugin = (filter?: CreateFilter) => {
  const isTest = process.env['NODE_ENV'] === 'test' || !!process.env['VITEST']
  const filter$$ = filter ?? isTest ? {
    filter: createAngularFilter()
  }: {} 
  const filter$ = filter$$.filter ?? createElementFilter()
  return angular({
    jit: true,
    liveReload: true,
    tsconfig: isTest ? 'tsconfig.spec.json': 'tsconfig.json',
    inlineStylesExtension: 'scss',
    transformFilter(_, id) {
      const condition = filter$?.tsFilter?.(id) || filter$?.cssFilter?.(id)
      const result = filter ? (!condition): condition
      if (result) {
        return false
      }
      return true
    }
  })
}

export const Angular = (filter?: CreateFilter) => {
  return [
    angular({ 
      jit: true, 
      liveReload: true,
      tsconfig: join(process.cwd(), 'tsconfig.json'),
      inlineStylesExtension: 'scss',
      transformFilter(_, id) {
        if (filter?.tsFilter?.(id) || filter?.cssFilter?.(id)) {
          return false
        }
        return true
      }
    })
  ] as import('rollup').Plugin[][]
}

export const SwcPlugin = () => {
  return swcPlugin() as PluginOption
}

export const ProxyServer = (
  options: Record<string, ProxyOptions>
) => {
  const keyOptions = Object.keys(options ?? {})
  return {
    name: 'proxy-server',
    config(config) {
      config.server = {
        proxy: keyOptions.reduce((acc, key) => {
          const configOptions = options?.[key] ?? {}
          return Object.assign(acc, {
            [key]: createProxyConfig({ 
              ...configOptions, 
              ...configOptions.rewrite 
                ? {}: { rewrite: (path) => path.replace(key, '') }
            })
          })
        }, {} as Record<string, | ProxyOptions>),
        ...config.server
      }
      return config
    }
  } as PluginOption
}