import { mergeConfig, defineConfig } from 'vitest/config'
import { createVitestProjects } from './packages/tests/src/utils'

import sharedConfig from './packages/tests/vitest.config'

export default mergeConfig(
  sharedConfig,
  defineConfig({
    test: {
      setupFiles: 'packages/tests/src/test-setup.ts',
      reporters: 'tree',
      projects: createVitestProjects(
        'elements'
      )
    }
  })
)