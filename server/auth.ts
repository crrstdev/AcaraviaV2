import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db } from './db';
import type { UserRole } from '../src/types';

// In-memory random fallback secret if JWT_SECRET env var is unset
const RUNTIME_JWT_SECRET = process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0
  ? process.env.JWT_SECRET.trim()
  : crypto.randomBytes(32).toString('hex');

export interface JwtPayload {
  userId: number;
  email: string;
  role: UserRole;
  name: string;
}

export interface AuthedRequest extends Request {
  user?: JwtPayload;
}

export function signAuthToken(payload: JwtPayload): string {
  return jwt.sign(payload, RUNTIME_JWT_SECRET, { expiresIn: '24h' });
}

export function verifyAuthToken(token: string): JwtPayload {
  return jwt.verify(token, RUNTIME_JWT_SECRET) as JwtPayload;
}

export function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    try {
      req.user = verifyAuthToken(token);
    } catch {
      req.user = undefined;
    }
  }
  next();
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi tidak ditemukan. Silakan masuk terlebih dahulu.' });
    return;
  }
  const token = header.slice(7).trim();
  try {
    req.user = verifyAuthToken(token);
    next();
  } catch {
    res.status(401).json({ error: 'Token tidak valid atau telah kedaluwarsa.' });
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Autentikasi diperlukan.' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Akses ditolak untuk peran akun Anda.' });
      return;
    }
    next();
  };
}

export function logAudit(
  userId: number | null,
  action: string,
  targetTable: string,
  targetId: string | number | null,
  details: string,
  ipAddress?: string
): void {
  try {
    db.prepare(
      'INSERT INTO audit_logs (user_id, action, target_table, target_id, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(userId, action, targetTable, targetId ? String(targetId) : null, details, ipAddress || null);
  } catch {
    // Audit logging must not crash primary request
  }
}
