import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const base = process.env.APP_BASE || '/herramientas/incomeweave/'
if (!/^\/(?:[a-z\d_-]+\/)*$/i.test(base))
  throw new Error('APP_BASE must be a path like /herramientas/incomeweave/')
export default defineConfig({
  base,
  plugins: [
    react(),
    {
      name: 'vite-dev-csp',
      apply: 'serve',
      transformIndexHtml(html) {
        return html.replace(
          /<meta\s+http-equiv="Content-Security-Policy"[^>]+>/i,
          '',
        )
      },
    },
  ],
  build: {
    target: 'es2022',
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react',
              test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
            },
          ],
        },
      },
    },
  },
  preview: { host: 'localhost', port: 4187 },
})
