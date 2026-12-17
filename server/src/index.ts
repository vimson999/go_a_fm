import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import { config } from './config.js';
import { createDatabase } from './db/database.js';
import { createApiRouter } from './routes/api.js';
import { ensureSeedBatch20 } from './services/redeemService.js';

export function buildApp(dbPath?: string) {
  const db = createDatabase(dbPath);
  // Ensure the initial 20 limited free-trial redeem codes batch exists on startup
  ensureSeedBatch20(db);

  fs.mkdirSync(config.uploadsDir, { recursive: true });
  fs.mkdirSync(config.outputsDir, { recursive: true });

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '12mb' }));
  app.use('/api', createApiRouter(db));
  app.use('/uploads', express.static(config.uploadsDir));
  app.use('/outputs', express.static(config.outputsDir));
  if (fs.existsSync(config.webDir)) {
    app.use(express.static(config.webDir));
  }

  return { app, db };
}

const isDirectRun =
  process.argv[1] &&
  (process.argv[1].endsWith('index.ts') || process.argv[1].endsWith('index.js'));

if (isDirectRun) {
  const { app } = buildApp();
  app.listen(config.port, () => {
    console.log(`[go_a_fm] API server running at http://localhost:${config.port}/api/health`);
  });
}
