import 'dotenv/config';
import express from 'express';
import path from 'path';

const app = express();
app.set('trust proxy', 1);

app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'ACARAVIA' });
});

async function startServer() {
  const defaultPort = process.env.NODE_ENV === 'production' ? 6000 : 3000;
  const port = Number(process.env.PORT || defaultPort);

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
    console.log(`ACARAVIA server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
