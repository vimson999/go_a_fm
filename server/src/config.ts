import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '..');
const projectRoot = path.resolve(serverRoot, '..');

export const config = {
  port: Number(process.env.PORT || 8787),
  nodeEnv: process.env.NODE_ENV || 'development',
  isDev: (process.env.NODE_ENV || 'development') !== 'production',
  dbPath: process.env.DB_PATH
    ? path.resolve(serverRoot, process.env.DB_PATH)
    : path.resolve(serverRoot, 'data/go_a_fm.sqlite'),
  webDir: process.env.WEB_DIR
    ? path.resolve(serverRoot, process.env.WEB_DIR)
    : path.resolve(projectRoot, 'web'),
  uploadsDir: process.env.UPLOADS_DIR
    ? path.resolve(serverRoot, process.env.UPLOADS_DIR)
    : path.resolve(serverRoot, 'data/uploads'),
  outputsDir: process.env.OUTPUTS_DIR
    ? path.resolve(serverRoot, process.env.OUTPUTS_DIR)
    : path.resolve(serverRoot, 'data/outputs'),
  jwtSecret: process.env.JWT_SECRET || 'dev-insecure-jwt-secret-change-me',
  wx: {
    appId: process.env.WX_APPID || '',
    appSecret: process.env.WX_APPSECRET || '',
    vpayOfferId: process.env.WX_VPAY_OFFER_ID || '',
    vpayAppKey: process.env.WX_VPAY_APP_KEY || '',
    vpayEnv: Number(process.env.WX_VPAY_ENV ?? 1), // 0=prod, 1=sandbox
    vpayCurrency: process.env.WX_VPAY_CURRENCY || 'CNY',
  },
  workerToken: process.env.WORKER_TOKEN || 'dev-worker-secret',
  newUserBonusCredits: Number(process.env.NEW_USER_BONUS_CREDITS || 150),
  seedBatch: {
    batchCode: process.env.SEED_BATCH_CODE || 'SEED_BATCH_01',
    maxCodes: Number(process.env.SEED_BATCH_MAX_CODES || 20),
    creditsPerCode: Number(process.env.SEED_CODE_CREDITS || 300),
  },
};
