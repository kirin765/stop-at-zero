import { defineConfig } from '@apps-in-toss/web-framework/config'

export default defineConfig({
  appName: 'stop-at-zero',
  brand: {
    primaryColor: '#120a1f',
  },
  permissions: [],
  webView: {
    allowsInlineMediaPlayback: true,
    overScrollMode: 'never',
    mediaPlaybackRequiresUserAction: true,
  },
  webBundleDir: 'dist',
})
