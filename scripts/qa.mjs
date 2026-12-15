import { preview } from 'vite'
import { spawn } from 'node:child_process'
import { once } from 'node:events'

const server = await preview({
  preview: { host: '127.0.0.1', port: 0, strictPort: false },
})
try {
  const port = server.httpServer.address().port
  const url = 'http://127.0.0.1:' + port + server.config.base
  for (const test of [
    'session',
    'accessibility',
    'pwa',
    'update',
    'guide',
    'monthly',
    'delay-backup',
  ]) {
    const child = spawn(process.execPath, ['tests/' + test + '.mjs'], {
      stdio: 'inherit',
      env: { ...process.env, PREVIEW_URL: url },
    })
    const [code] = await once(child, 'exit')
    if (code !== 0) throw new Error(test + ' QA failed')
  }
} finally {
  await server.close()
}
