import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import JSZip from 'jszip';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

const ZIP_EXCLUDED_DIRS = new Set(['node_modules', '.git', '.vite', '.aistudio']);
const ZIP_EXCLUDED_FILES = new Set(['.env', '.env.local', '.env.production']);

function addDirectoryToZip(zip: JSZip, rootDir: string, currentDir: string) {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (ZIP_EXCLUDED_DIRS.has(entry.name)) continue;
      addDirectoryToZip(zip, rootDir, path.join(currentDir, entry.name));
    } else if (entry.isFile()) {
      if (ZIP_EXCLUDED_FILES.has(entry.name) || entry.name.endsWith('.zip')) continue;
      const fullPath = path.join(currentDir, entry.name);
      const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');
      zip.file(relPath, fs.readFileSync(fullPath));
    }
  }
}

app.get('/api/export-zip', async (_req, res) => {
  try {
    const zip = new JSZip();
    addDirectoryToZip(zip, __dirname, __dirname);
    const buffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="calculab-apk-source.zip"');
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch (err) {
    console.error('Export ZIP error:', err);
    res.status(500).json({ error: 'Failed to generate project ZIP archive.' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CalcuLab server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
