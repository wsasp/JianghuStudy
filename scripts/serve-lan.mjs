import { createReadStream } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { createServer } from 'node:https'
import { isIPv4 } from 'node:net'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const { values } = parseArgs({
  options: {
    host: { type: 'string' },
    port: { type: 'string', default: '8443' },
    cert: { type: 'string' },
    key: { type: 'string' },
  },
})
const port = Number(values.port)
if (!isIPv4(values.host ?? '') || values.host === '0.0.0.0'
  || !Number.isInteger(port) || port < 1 || port > 65535 || !values.cert || !values.key) {
  throw new Error('用法：npm run serve:lan -- --host <本机局域网 IPv4> --port 8443 --cert <证书 PEM> --key <私钥 PEM>')
}

const root = fileURLToPath(new URL('../dist', import.meta.url))
await stat(resolve(root, 'index.html'))
await stat(resolve(root, 'sw.js'))
const types = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
}

const server = createServer({ cert: await readFile(values.cert), key: await readFile(values.key) }, async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'https://localhost').pathname)
    const filename = resolve(root, pathname === '/' ? 'index.html' : `.${pathname}`)
    const contentType = types[extname(filename)]
    if (!filename.startsWith(`${root}${sep}`) || !contentType) {
      response.writeHead(404).end()
      return
    }
    const file = await stat(filename)
    if (!file.isFile()) { response.writeHead(404).end(); return }
    response.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': file.size,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    })
    if (request.method === 'HEAD') response.end()
    else createReadStream(filename).on('error', () => response.destroy()).pipe(response)
  } catch (error) {
    response.writeHead(error instanceof URIError ? 400 : 404).end()
  }
})
server.listen(port, values.host, () => {
  console.log(`在同一 Wi-Fi 下打开 https://${values.host}:${port}/`)
  console.log('设备安装并完成缓存后，可按 Ctrl+C 关闭安装服务。')
})
