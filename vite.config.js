import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { processSamMessage } from './server/samBackend.js'

function samDevServerPlugin(env) {
  return {
    name: 'sam-dev-server',
    configureServer(server) {
      server.middlewares.use('/api/sam', async (req, res, next) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          return res.end(JSON.stringify({ error: 'METHOD_NOT_ALLOWED' }));
        }

        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });

        req.on('end', async () => {
          try {
            const parsed = JSON.parse(body || '{}');
            const apiKey = env.OPENAI_API_KEY || process.env.OPENAI_API_KEY;

            const result = await processSamMessage({
              message: parsed.message,
              chatHistory: parsed.chatHistory,
              context: parsed.context,
              apiKey,
            });

            res.statusCode = result.error ? (result.error === 'MISSING_API_KEY' ? 503 : 500) : 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(result));
          } catch (err) {
            console.error('[Vite Sam Middleware Error]:', err);
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'SERVER_ERROR', message: "Sorry, I couldn't process that right now. Please try again." }));
          }
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [
      react(),
      tailwindcss(),
      samDevServerPlugin(env),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'auto',
        manifest: {
          id: '/',
          name: 'Minddo',
          short_name: 'Minddo',
          description: 'Personal Life Operating System: Tasks, Meals, Groceries, Habits, and Expenses',
          theme_color: '#703ceb',
          background_color: '#0a0a0b',
          display: 'standalone',
          orientation: 'portrait',
          scope: '/',
          start_url: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'maskable',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          screenshots: [
            {
              src: '/screenshots/mobile-1-dashboard.jpg',
              sizes: '472x1024',
              type: 'image/jpeg',
              form_factor: 'narrow',
              label: 'Minddo Dashboard with daily task summary, priority tasks, and habits',
            },
            {
              src: '/screenshots/mobile-2-sam.jpg',
              sizes: '472x1024',
              type: 'image/jpeg',
              form_factor: 'narrow',
              label: 'Sam (Smart Action Manager) conversational assistant',
            },
            {
              src: '/screenshots/mobile-3-tasks.jpg',
              sizes: '472x1024',
              type: 'image/jpeg',
              form_factor: 'narrow',
              label: 'Tasks view with priority filters, sorting, and list management',
            },
            {
              src: '/screenshots/mobile-4-habits.jpg',
              sizes: '472x1024',
              type: 'image/jpeg',
              form_factor: 'narrow',
              label: 'Habits tracker with weekly check-ins and paused habits',
            },
            {
              src: '/screenshots/mobile-5-meal-planner.jpg',
              sizes: '472x1024',
              type: 'image/jpeg',
              form_factor: 'narrow',
              label: 'Weekly Meal Planner with daily slots and linked ingredients',
            },
            {
              src: '/screenshots/mobile-6-grocery.jpg',
              sizes: '472x1024',
              type: 'image/jpeg',
              form_factor: 'narrow',
              label: 'Grocery list with weekly budget and completion progress',
            },
            {
              src: '/screenshots/mobile-7-calendar.jpg',
              sizes: '472x1024',
              type: 'image/jpeg',
              form_factor: 'narrow',
              label: 'Calendar view with priority-coded task indicators',
            },
            {
              src: '/screenshots/mobile-8-notes.jpg',
              sizes: '472x1024',
              type: 'image/jpeg',
              form_factor: 'narrow',
              label: 'Notes with search and photo or PDF attachments',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webp}'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//],
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
        },
      }),
    ],
  };
});
