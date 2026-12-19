import crypto from 'crypto';
import fs from 'fs';
import multer from 'multer';
import path from 'path';

export const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.mp4', '.pdf', '.zip']);
const ALLOWED_MIME_PREFIXES = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'application/pdf', 'application/zip', 'application/x-zip-compressed'];

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '';
    const uniqueName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${safeExt}`;
    cb(null, uniqueName);
  },
});

export const safeUpload = multer({
  storage,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB max
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_PREFIXES.includes(file.mimetype)) {
      cb(new Error('Format file tidak diizinkan. Gunakan JPG, PNG, WEBP, MP4, PDF, atau ZIP.'));
      return;
    }
    cb(null, true);
  },
});

export function resolveUploadPath(filename: string): string | null {
  const sanitized = path.basename(filename);
  const resolved = path.resolve(UPLOAD_DIR, sanitized);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

export function getStorageStatus(): { provider: string; bucket: string; endpoint: string } {
  if (process.env.MINIO_ENDPOINT) {
    return {
      provider: 'MinIO / S3-Compatible',
      bucket: process.env.MINIO_BUCKET || 'acaravia-media',
      endpoint: process.env.MINIO_ENDPOINT,
    };
  }
  return {
    provider: 'Local Secure Storage',
    bucket: 'uploads',
    endpoint: '/uploads',
  };
}
