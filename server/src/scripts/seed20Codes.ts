import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDatabase } from '../db/database.js';
import { ensureSeedBatch20 } from '../services/redeemService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '../..');

const db = createDatabase();
const { batch, codes } = ensureSeedBatch20(db);

const outFile = path.join(serverRoot, `data/seed_codes_${batch.batchCode}.txt`);
const lines = [
  `# ${batch.title}`,
  `# 批次号: ${batch.batchCode} | 每码额度: ${batch.creditsPerCode} 积分 | 已核销: ${batch.redeemedCount}/${batch.totalGenerated}`,
  `# 生成时间: ${new Date().toISOString()}`,
  '',
  ...codes.map((c, idx) => `${String(idx + 1).padStart(2, '0')}. ${c.code}  [${c.status}]`),
  '',
];

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, lines.join('\n'), 'utf-8');

console.log(`Generated/Verified ${batch.totalGenerated} seed codes (${batch.creditsPerCode} credits each).`);
console.log(`Exported local list (gitignored): ${outFile}`);
