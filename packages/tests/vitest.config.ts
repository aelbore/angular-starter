/// <reference types="vitest" />

import { defineConfig, mergeConfig } from 'vitest/config'

import baseConfig from '../tools/vite.config'

export default mergeConfig(
  baseConfig, 
  defineConfig({          
    test: {
      env: {
        VITEST: 'test'
      },
      globals: true,
      coverage: {
        provider: 'v8',
        allowExternal: true,
        cleanOnRerun: true,
        reporter: [ 'lcov', 'html', 'text' ]
      },
      environment: 'jsdom',
      disableConsoleIntercept: false      
    }
  })
)
