import { defineConfig, mergeConfig } from 'vite'
import { defaultConfig } from 'toolsetx'

import { 
  createElementFilter as createFilter, 
  AngularPlugin, 
  SwcPlugin,
  ViteInlineElementPlugin as VitePlugin, 
  ConfigAlias
} from './src'

export default mergeConfig(
  defaultConfig, 
  defineConfig({
    plugins: [
      ConfigAlias(),
      AngularPlugin(),
      VitePlugin({
        element: {
          createFilter,
          superClass: 'CustomElement'
        },
        css: {
          createFilter,
          importPackage: '@lithium/elements/core'
        }
      }),
      SwcPlugin()      
    ]
  })
)
