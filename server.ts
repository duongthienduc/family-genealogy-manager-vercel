import express from 'express';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';

// Load environment variables
dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 3000;

// Middleware to parse JSON bodies
app.use(express.json());

// Import API handlers
// Note: We use dynamic imports or require because these are likely ES modules
// and we want to ensure they are loaded correctly.
// However, since we are using tsx, we can use static imports if they are compatible.
// Let's use dynamic imports inside the route handler to catch errors gracefully if a file is missing or has errors.

const apiRoutes = [
  { path: '/api/auth', module: './api/auth.ts' },
  { path: '/api/profile', module: './api/profile.ts' },
  { path: '/api/members', module: './api/members.ts' },
  { path: '/api/member', module: './api/member.ts' },
  { path: '/api/users', module: './api/users.ts' },
  { path: '/api/events', module: './api/events.ts' },
  { path: '/api/setup', module: './api/setup.ts' },
  { path: '/api/audit', module: './api/audit.ts' },
];

// Register API routes
apiRoutes.forEach(route => {
  app.all(route.path, async (req, res) => {
    try {
      // Dynamic import
      // We need to resolve the path relative to the current file
      const modulePath = path.resolve(__dirname, route.module);
      const handler = (await import(modulePath)).default;
      
      if (typeof handler === 'function') {
        await handler(req, res);
      } else {
        console.error(`Handler for ${route.path} is not a function`);
        res.status(500).json({ error: 'Internal Server Error' });
      }
    } catch (error) {
      console.error(`Error handling ${route.path}:`, error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production static file serving (if built)
    app.use(express.static(path.join(__dirname, 'dist')));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
