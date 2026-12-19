import 'dotenv/config';
import express from 'express';
import path from 'path';
import rateLimit from 'express-rate-limit';
import { initSchema, seedDatabase } from './server/db';
import { authRouter } from './server/routes/authRoutes';
import { marketplaceRouter } from './server/routes/marketplaceRoutes';
import { bookingRouter } from './server/routes/bookingRoutes';
import { dashboardRouter } from './server/routes/dashboardRoutes';
import { resolveUploadPath } from './server/storage';

initSchema();
seedDatabase();

const app = express();
app.set('trust proxy', 1);

app.use(express.json({ limit: '4mb' }));

// Global API rate limit
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

// Safe confined upload file serving
app.get('/uploads/:filename', (req, res) => {
  const resolved = resolveUploadPath(req.params.filename);
  if (!resolved) {
    res.status(400).json({ error: 'Nama file tidak valid.' });
    return;
  }
  res.sendFile(resolved, (err) => {
    if (err) {
      res.status(404).json({ error: 'File tidak ditemukan.' });
    }
  });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'ACARAVIA.COM API' });
});

app.use('/api/auth', authRouter);
app.use('/api', marketplaceRouter);
app.use('/api', bookingRouter);
app.use('/api', dashboardRouter);

// Error handler for Multer & JSON errors
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  res.status(400).json({ error: err.message || 'Permintaan tidak valid.' });
});

async function startServer() {
  const port = Number(process.env.PORT || 3000);

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`ACARAVIA.COM server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
