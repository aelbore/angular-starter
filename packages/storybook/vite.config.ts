import { defineConfig, mergeConfig } from 'vite'
import { ProxyServer, createProxyConfig } from '../tools/src'

import sharedConfig from '../tools/vite.config'

export default mergeConfig(
  sharedConfig, 
  defineConfig({
    optimizeDeps: {
      include: [
        '@storybook/angular/client',
        '@angular/compiler',
        '@angular/platform-browser',
        '@angular/platform-browser/animations',
        'tslib',
        'zone.js'
      ]
    },
    plugins: [
      ProxyServer({
        '/service': createProxyConfig() 
      })
    ],
    define: {
      STORYBOOK_ANGULAR_OPTIONS: JSON.stringify({ 
        experimentalZoneless: false 
      }) 
    }
  })
)