import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

/**
 * Saat `npm run dev`, endpoint /functions/v1/ai dilayani langsung oleh kode Edge Function
 * (supabase/functions/ai/handler.ts) memakai key di .env — jadi fitur AI bisa dicoba lokal
 * tanpa deploy. Kode ini hanya jalan di Node (server dev), tidak ikut ke bundle browser.
 */
function devAiFunction(env) {
  return {
    name: 'sitria-dev-ai-function',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/functions/v1/ai', async (req, res) => {
        try {
          const [{ handle }, { createClient }] = await Promise.all([
            server.ssrLoadModule('/supabase/functions/ai/handler.ts'),
            import('@supabase/supabase-js'),
          ])
          const chunks = []
          for await (const c of req) chunks.push(c)
          const ctrl = new AbortController()
          res.on('close', () => { if (!res.writableEnded) ctrl.abort() })
          const request = new Request(`http://localhost${req.originalUrl}`, {
            method: req.method,
            headers: req.headers,
            body: ['GET', 'HEAD', 'OPTIONS'].includes(req.method) ? undefined : Buffer.concat(chunks),
            signal: ctrl.signal,
          })
          const response = await handle(request, {
            ...env,
            SUPABASE_URL: env.VITE_SUPABASE_URL,
            SUPABASE_ANON_KEY: env.VITE_SUPABASE_ANON_KEY,
          }, createClient)
          res.writeHead(response.status, Object.fromEntries(response.headers))
          if (response.body) for await (const c of response.body) res.write(c)
          res.end()
        } catch (e) {
          if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ error: `Dev AI function error: ${e.message}` }))
        }
      })
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '') // termasuk variabel tanpa prefix VITE_ (hanya untuk server dev)
  return {
    plugins: [vue(), devAiFunction(env)],
    resolve: {
      alias: {
        // Use full Vue build with runtime template compiler so component
        // objects defined with `template: '<svg>...</svg>'` render correctly.
        vue: 'vue/dist/vue.esm-bundler.js'
      }
    },
    base: process.env.NODE_ENV === 'production' ? '/sitria/' : '/',
    server: {
      port: 5173,
      open: true
    }
  }
})
