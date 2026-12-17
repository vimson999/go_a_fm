import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';

const MIME_EXT_MAP: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/**
 * Persist a base64 data-URL IP photo under server/data/uploads/user_<id>/ and return its public path.
 */
export function saveIpPhotoFromDataUrl(userId: number, dataUrl: string): { url: string; bytes: number } {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i.exec((dataUrl || '').trim());
  if (!match) {
    throw new Error('INVALID_IMAGE_TYPE');
  }
  const mime = match[1].toLowerCase();
  const ext = MIME_EXT_MAP[mime];
  if (!ext) {
    throw new Error('INVALID_IMAGE_TYPE');
  }

  const buf = Buffer.from(match[2], 'base64');
  if (buf.length === 0 || buf.length > MAX_UPLOAD_BYTES) {
    throw new Error('IMAGE_TOO_LARGE');
  }

  const userFolder = `user_${userId}`;
  const targetDir = path.join(config.uploadsDir, userFolder);
  fs.mkdirSync(targetDir, { recursive: true });

  const fileName = `ip_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(targetDir, fileName), buf);

  return {
    url: `/uploads/${userFolder}/${fileName}`,
    bytes: buf.length,
  };
}
