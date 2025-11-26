import type { Plugin } from 'vite'
import type { StorybookConfig } from './types'

export default {
  stories: [ 
    '../**/*.stories.@(js|jsx|mjs|ts|tsx)' 
  ],
  addons: [
    '@storybook/addon-links',
    '@storybook/addon-a11y',
    '@storybook/addon-docs'
  ],
  framework: {
    name: '@storybook/angular',
    options: {}
  },
  core: {
    builder: {
      name: '@storybook/builder-vite',
      options: {}
    }
  },
  async viteFinal(config) { 
    const vite = await import('vite')
    return vite.mergeConfig(
      config,
      vite.defineConfig({ 
        plugins: Object.assign([], 
          config.plugins?.flat()?.filter(plugin => {
            const p = plugin as Plugin
            return p.name?.includes('proxy-server')
          }))
      })
    )
  }
} satisfies StorybookConfig