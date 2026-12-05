import { spawn } from 'node:child_process'
const url =
  process.env.FRONTEND_DEVSERVER_URL || `http://localhost:${process.env.WAILS_VITE_PORT || 9245}`
const deadline = Date.now() + 120_000
let ready = false
while (Date.now() < deadline) {
  try {
    const result = await fetch(url, { signal: AbortSignal.timeout(2000) })
    if (result.ok) {
      ready = true
      break
    }
  } catch {
    /* Vite is still starting. */
  }
  await new Promise((resolve) => setTimeout(resolve, 250))
}
if (!ready) {
  console.error(`Vite did not become ready at ${url} within 120 seconds.`)
  process.exit(1)
}
const child = spawn(
  'go',
  [
    'run',
    'github.com/wailsapp/wails/v3/cmd/wails3@v3.1.0',
    'task',
    process.argv[2] === 'web' ? 'run:server' : 'run',
  ],
  { stdio: 'inherit', env: process.env },
)
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal))
child.on('exit', (code) => process.exit(code ?? 1))
child.on('error', (error) => {
  console.error(error)
  process.exit(1)
})
