import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// `vite preview` (and so the end-to-end tests) runs under the production
// content policy; only a local API over http is added
const policy = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'))
  .headers[0].headers.find((h) => h.key === 'Content-Security-Policy')
  .value.replace("connect-src 'self'", "connect-src 'self' http://localhost:*")
  .replace('; upgrade-insecure-requests', '')

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // the content policy only allows font files, not fonts inlined in the CSS
  build: { assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined) },
  preview: { headers: { 'Content-Security-Policy': policy } },
  test: { include: ['tests/**/*.test.{js,jsx}'] },
})
