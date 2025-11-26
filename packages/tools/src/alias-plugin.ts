import { existsSync, statSync } from 'node:fs'
import { dirname, extname, isAbsolute, join, resolve } from 'node:path'
import { createRequire } from 'node:module'

import { readdir, mkdir, writeFile } from 'node:fs/promises'

import { Alias, normalizePath, PluginOption } from 'vite'
import type { TsConfigResult } from 'get-tsconfig'

type FileRecord = {
  key: string
  value: string[]
}

type TSConfigPaths = Record<string, string[]>

type TSConfigResult = {
  extends?: string[] | string
} & TsConfigResult

type ProcessTSConfig = Record<string, Record<string, string>>

const excludeFiles = [ '.spec.ts', '.html', '.css', '.scss', '.json' ]
const indexFileOnly = [ 'packages/elements', 'packages/components', 'packages/pages' ]

const require$ = createRequire(import.meta.url)

const cache = new Map<string, Alias[]>(), ALIAS_KEY = 'ALIAS_KEY'

const hastIndexOnly = (fullPath: string) => {
  const originalPath = normalizePath(fullPath)
  return indexFileOnly.some(path => originalPath.includes(normalizePath(path)))
}

const walk = async (rootDir: string): Promise<string[]> => {
  const items = await readdir(rootDir, { withFileTypes: true })  
  const files = await Promise.allSettled(
    items.map(async item => {
      const fullPath = join(rootDir, item.name)
      if (item.isDirectory()) { 
        const index = join(fullPath, 'index.ts')
        const paths = await walk(fullPath)
        return existsSync(index) ? [ normalizePath(index), ...paths ]: paths
      } else if (item.isFile()) { 
        if (
          (hastIndexOnly(fullPath) && existsSync(join(dirname(fullPath), 'index.ts'))) ||
          (excludeFiles.some(e => item.name.endsWith(e)))
        ) return []
        return [ normalizePath(fullPath) ]
      }
      return []
    })
  )
  return files.filter(r => r.status === 'fulfilled')
    .map(r => r.value)
    .flat()
}

const processResultFiles = (key: string, files: FileRecord[]) => 
  files.reduce((acc, fileRecord) => { 
    const k = key.replace('/*', '')
    fileRecord.value.forEach(record => {
      const mod = record.replace(fileRecord.key, k)
        .split('/')
        .filter(f => f !== 'index.ts')
        .join('/')
      const ext = extname(mod)
      const moduleKey = ext.includes('.ts') ? mod.slice(0, -ext.length) : mod
      acc[moduleKey] = record
    })
    return acc
}, {} as Record<string, string>)

const processPaths = async (tsconfigPath: string, paths: TSConfigPaths) => {
  const results = {} as ProcessTSConfig, rootDir = dirname(tsconfigPath)
  for (const [ key, value ] of Object.entries(paths)) { 
    if (key.endsWith('/*')) { 
      const files = await Promise.allSettled(
        value.map(async file => {
          const rootPath = join(rootDir, file.replace('/*', ''))
          const walkedFiles = await walk(rootPath)
          return { key: normalizePath(rootPath), value: walkedFiles }
        })
      )
      results[key] = processResultFiles(
        key,
        files.filter(r => r.status === 'fulfilled').map(r => r.value).flat()
      )
    } else {
      results[key] = value.reduce((acc, val) => {
        return Object.assign({}, acc, {
          [key]: normalizePath(join(rootDir, val))
        })
      }, {} as Record<string, string>)
    }
  }
  return results
}

const getTSConfigs = (rootDir: string, visited = new Set()) => {
  const isTest = process.env['NODE_ENV'] === 'test' || !!process.env['VITEST']
  const tsconfig = isTest ? 'tsconfig.spec.json': 'tsconfig.json'
  const tsconfigPath = statSync(rootDir).isDirectory() ? join(rootDir, tsconfig): rootDir

  if (visited.has(tsconfigPath)) { 
    return []
  }

  visited.add(tsconfigPath)

  const config = require$(tsconfigPath) as TSConfigResult
  const tsconfigExtends = (
    config?.extends
    ? Array.isArray(config.extends)
      ? config.extends
      : [ config.extends ]
    : []
  ) 

  const tsconfigPaths = [] as string[]
  for (const extend of tsconfigExtends) { 
    let resolvePath
    try {
      resolvePath = require$.resolve(extend, { paths: [ process.cwd() ] })
    } catch {
      resolvePath = isAbsolute(extend) ? extend: resolve(dirname(rootDir), extend)
    }
    tsconfigPaths.push(resolvePath)
    const subs = getTSConfigs(resolvePath, visited)
    subs?.forEach(sub => {
      tsconfigPaths.push(sub)
    })
  }

  return tsconfigPaths
}

const getTsConfigPaths = async (rootDir: string) => {
  const tsconfigs = getTSConfigs(rootDir), paths = {} as Record<string, ProcessTSConfig>
  for (const tsconfig of tsconfigs) { 
    const tsconfigPaths = require$(tsconfig)?.compilerOptions?.paths as TSConfigPaths
    if (tsconfigPaths) { 
      const processedPaths = await processPaths(tsconfig, tsconfigPaths)
      paths[tsconfig] = processedPaths
    }
  }
  return paths
}

const processAlias = (alias: Record<string, string>) => { 
  const pathAlias = Object.keys(alias).reverse()
  return Object.assign([],
    pathAlias.reduce((acc, key) => { 
      acc.push({ find: key, replacement: alias[key] })
      return acc
    }, [] as Alias[])
  )
}

const createViteAlias = (tsconfigPaths: Record<string, ProcessTSConfig>) => { 
  const entries = Object.entries(tsconfigPaths)
  return entries.reduce((acc, [, file ]) => {
    const paths = Object.entries(file)
    for (const [, value ] of paths) { 
      acc = Object.assign({}, acc, value)
    }
    return acc
  }, {} as Record<string, string>)
}

const viteAlias = async (rootDir?: string) => {
  if (cache.has(ALIAS_KEY)) return cache.get(ALIAS_KEY)!

  const root = rootDir ?? process.cwd()
  const aliasPath = join(
    root, 
    ...[ 'node_modules', '.ui-kit', 'paths.alias.json' ]
  )

  if (existsSync(aliasPath)) { 
    return cache.set(ALIAS_KEY, require$(aliasPath)).get(ALIAS_KEY)!
  }

  const paths = await getTsConfigPaths(root)
  const alias = processAlias(createViteAlias(paths))

  await mkdir(dirname(aliasPath), { recursive: true })
  await writeFile(aliasPath, JSON.stringify(alias, null))

  return alias
}

export const ConfigAlias = () => ({
  name: 'config-alias',
  enforce: 'pre',
  async config(config) {
    const alias = await viteAlias(config.root)
    config.resolve = {
      ...config.resolve,
      alias
    }
    return config
  }
} as PluginOption)