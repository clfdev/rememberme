import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.rememberme.app',
  appName: 'RememberMe',
  webDir: 'dist',
  plugins: {
    SystemBars: {
      // Injeta --safe-area-inset-* no CSS para o topo não ficar embaixo da barra de status.
      insetsHandling: 'css',
      initialViewportFitValueHint: 'cover',
    },
  },
}

export default config
