import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { initializeDatabase } from './server/db.ts';
import { seedDatabase } from './server/seed.ts';
import authRoutes from './server/routes/authRoutes.ts';
import recipeRoutes from './server/routes/recipeRoutes.ts';
import favoriteRoutes from './server/routes/favoriteRoutes.ts';
import reviewRoutes from './server/routes/reviewRoutes.ts';
import plannerRoutes from './server/routes/plannerRoutes.ts';
import groceryRoutes from './server/routes/groceryRoutes.ts';

initializeDatabase();
seedDatabase();

async function startServer(): Promise<void> {
  const app = express();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Scoped CORS for local Expo mobile dev clients (never wildcard with auth)
  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    const allowedOrigins = new Set([
      `http://localhost:${port}`,
      `http://127.0.0.1:${port}`,
      'http://localhost:8081',
      'http://localhost:19006',
      'http://127.0.0.1:8081',
      'http://127.0.0.1:19006',
    ]);
    if (process.env.APP_URL) {
      allowedOrigins.add(process.env.APP_URL.replace(/\/$/, ''));
    }
    if (origin && (allowedOrigins.has(origin) || /^exp:\/\//.test(origin))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  // Health & API routes
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, database: 'sqlite', app: 'MealMate' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/recipes', recipeRoutes);
  app.use('/api/favorites', favoriteRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/meal-plans', plannerRoutes);
  app.use('/api/groceries', groceryRoutes);

  // Unknown API route handler
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  // Centralized error handler without leaking internals
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[MealMate Server Error]', err);
    res.status(500).json({ error: 'Something went wrong on our end. Please try again.' });
  });

  app.listen(port, '0.0.0.0', () => {
    console.log(`MealMate server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MealMate server:', err);
  process.exit(1);
});
