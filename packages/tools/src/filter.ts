import { join, sep } from 'node:path'
import { createRequire } from 'node:module'
import { getParentDir } from 'toolsetx'

import type { CreateFilter } from 'qoi-cli'

const require$ = <T>(path: string) => {
  return (createRequire(import.meta.url)(path) as unknown) as T
}

const finalizeRootDir = (rootDir: string, folder?: string) => {
  const parts = rootDir.split(sep), result = []
  for (let i = 0; i < parts.length; i++) { 
    if (parts[i] === 'packages') {
      break
    } 
    result.push(parts[i])
  }
  if (folder && result.at(-1) !== folder) { 
    result.push(folder)
  }
  return result.join(sep)
}

export const createAngularFilter = (rootDir?: string) => { 
  // const root = rootDir ?? finalizeRootDir(
  //   getParentDir('packages/elements'), 'ui-kit'
  // )
  const root = rootDir ?? finalizeRootDir(
    getParentDir('packages/elements')
  )  
  const elements = [ 'packages/elements' ]
  const angular = [
    'packages/storybook',
    'packages/pages',
    'packages/components'
  ]
  const props = {
    rootDir: root,
    elements: elements.map(e => join(root, e, '**/*.ts')),
    elementsStyles: elements.map(e => join(root, e, '**/*.scss?inline')),
    angular: angular.map(a => join(root, a, '**/*.ts'))
  }

  const filter = require$<typeof import('@rollup/pluginutils')>('@rollup/pluginutils')

  return {
    tsFilter(id: string) { 
      return filter.createFilter(
        [ ...props.angular ],
        [ ...props.elements, ...props.elementsStyles ]
      )(id)
    },
    cssFilter(id: string) { 
      return filter.createFilter(props.elementsStyles)(id)
    }
  } as CreateFilter
}

export const createElementFilter = () => { 
  // const rootDir = finalizeRootDir(
  //   getParentDir('packages/elements'), 'ui-kit'
  // )
  // const parentRootDir = finalizeRootDir(
  //   getParentDir('packages/elements'), 'ui-kit'
  // )

  const rootDir = finalizeRootDir(getParentDir('packages/elements'))

  const include = join(rootDir, 'packages/elements')
  const exclude = [
    'packages/storybook',
    'packages/pages',
    'packages/components'
  ]

  const filter = require$<typeof import('@rollup/pluginutils')>('@rollup/pluginutils')

  return {
    tsFilter(id: string) { 
      return filter.createFilter(
        join(include, '**/*.ts'),
        exclude.map(e => join(rootDir, e, '**/*.ts'))
      )(id)
    },
    cssFilter(id: string) { 
      return filter.createFilter(
        join(include, '**/*.scss?inline')
      )(id)
    }
  }
}