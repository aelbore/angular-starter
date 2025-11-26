import { existsSync } from 'node:fs'
import { TestProjectConfiguration } from 'vitest/config'

export const createVitestProjects = (
  ...packages: string[]
) => packages.map(p => {
  const testsDir = `packages/${p}/tests`
  const setupFile = `${testsDir}/src/setup.ts`
  return {
    extends: true,
    test: {
      name: p,
      include: [ `${testsDir}/**/*.test.ts` ],
      ...(existsSync(setupFile) ? { setupFiles: [ setupFile ] } : {})
    }
  } as TestProjectConfiguration
})