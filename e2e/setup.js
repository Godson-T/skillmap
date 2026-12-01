import { build, preview } from 'vite'

// Keep the preview server in the runner process so teardown also works on Windows.
export default async function setup(config) {
  await build({ mode: 'e2e', logLevel: 'warn' })
  const url = new URL(config.projects[0].use.baseURL)
  const server = await preview({
    mode: 'e2e',
    preview: { host: url.hostname, port: Number(url.port), strictPort: true },
  })
  return () => server.close()
}
