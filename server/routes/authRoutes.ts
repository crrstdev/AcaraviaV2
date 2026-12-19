import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { db } from '../db';
import { logAudit, requireAuth, signAuthToken, type AuthedRequest } from '../auth';
import type { UserRole } from '../../src/types';

export const authRouter = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Terlalu banyak percobaan login. Silakan coba beberapa menit lagi.' },
});

function getUserPayloadById(userId: number) {
  const row = db.prepare(`
    SELECT u.id, u.name, u.email, u.phone, u.avatar_url, u.is_active, r.name as role,
           tp.id as talent_id
    FROM users u
    JOIN roles r ON r.id = u.role_id
    LEFT JOIN talent_profiles tp ON tp.user_id = u.id
    WHERE u.id = ?
  `).get(userId) as {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    avatar_url: string | null;
    is_active: number;
    role: UserRole;
    talent_id: number | null;
  } | undefined;

  return row;
}

authRouter.get('/admin-status', (_req, res) => {
  const adminRow = db.prepare(`
    SELECT u.id, u.email
    FROM users u
    JOIN roles r ON r.id = u.role_id
    WHERE r.name = 'admin'
    LIMIT 1
  `).get() as { id: number; email: string } | undefined;

  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  res.json({
    adminClaimed: Boolean(adminRow),
    envPasscodeConfigured: Boolean(envPasscode),
    adminEmail: adminRow?.email || null,
  });
});

authRouter.post('/claim-admin', authLimiter, (req, res) => {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    res.status(403).json({ error: 'ADMIN_PASSCODE sudah dikonfigurasi di server. Gunakan login admin.' });
    return;
  }

  const { name, email, password } = req.body as { name?: string; email?: string; password?: string };
  if (!name || !email || !password || password.length < 8) {
    res.status(400).json({ error: 'Nama, email valid, dan password minimal 8 karakter wajib diisi.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    const claimedUser = db.transaction(() => {
      const existingAdmin = db.prepare(`
        SELECT u.id FROM users u
        JOIN roles r ON r.id = u.role_id
        WHERE r.name = 'admin'
        LIMIT 1
      `).get();
      if (existingAdmin) {
        throw new Error('ADMIN_ALREADY_CLAIMED');
      }

      const existingEmail = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
      if (existingEmail) {
        throw new Error('EMAIL_EXISTS');
      }

      const adminRole = db.prepare("SELECT id FROM roles WHERE name = 'admin'").get() as { id: number };
      const hash = bcrypt.hashSync(password, 12);
      const inserted = db.prepare(
        'INSERT INTO users (role_id, name, email, password_hash) VALUES (?, ?, ?, ?)'
      ).run(adminRole.id, name.trim(), normalizedEmail, hash);
      return Number(inserted.lastInsertRowid);
    })();

    const user = getUserPayloadById(claimedUser)!;
    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });
    logAudit(user.id, 'ADMIN_CLAIMED', 'users', user.id, `First-run admin account claimed by ${user.email}`, req.ip);
    res.status(201).json({ token, user });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'ADMIN_ALREADY_CLAIMED') {
      res.status(409).json({ error: 'Akun admin sudah diklaim sebelumnya.' });
      return;
    }
    if (msg === 'EMAIL_EXISTS') {
      res.status(409).json({ error: 'Email sudah terdaftar.' });
      return;
    }
    res.status(500).json({ error: 'Gagal membuat akun admin.' });
  }
});

authRouter.post('/admin-login', authLimiter, (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!password) {
    res.status(400).json({ error: 'Password/passcode admin wajib diisi.' });
    return;
  }

  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    const expectedBuf = Buffer.from(envPasscode);
    const providedBuf = Buffer.from(password);
    if (expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
      res.status(401).json({ error: 'Passcode admin tidak sesuai.' });
      return;
    }

    let adminRow = db.prepare(`
      SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'admin' LIMIT 1
    `).get() as { id: number } | undefined;

    if (!adminRow) {
      const adminRole = db.prepare("SELECT id FROM roles WHERE name = 'admin'").get() as { id: number };
      const hash = bcrypt.hashSync(envPasscode, 10);
      const inserted = db.prepare(
        'INSERT INTO users (role_id, name, email, password_hash) VALUES (?, ?, ?, ?)'
      ).run(adminRole.id, 'Administrator Acaravia', 'admin@acaravia.com', hash);
      adminRow = { id: Number(inserted.lastInsertRowid) };
    }

    const user = getUserPayloadById(adminRow.id)!;
    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });
    logAudit(user.id, 'ADMIN_LOGIN', 'users', user.id, 'Admin login via environment passcode', req.ip);
    res.json({ token, user });
    return;
  }

  if (!email) {
    res.status(400).json({ error: 'Email dan password admin wajib diisi.' });
    return;
  }

  const row = db.prepare(`
    SELECT u.id, u.password_hash, r.name as role
    FROM users u
    JOIN roles r ON r.id = u.role_id
    WHERE u.email = ? AND r.name = 'admin'
  `).get(email.trim().toLowerCase()) as { id: number; password_hash: string; role: UserRole } | undefined;

  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    res.status(401).json({ error: 'Kredensial admin tidak valid.' });
    return;
  }

  const user = getUserPayloadById(row.id)!;
  const token = signAuthToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  });
  logAudit(user.id, 'ADMIN_LOGIN', 'users', user.id, 'Admin login via claimed credential', req.ip);
  res.json({ token, user });
});

authRouter.post('/register', authLimiter, (req, res) => {
  const { name, email, password, phone, role, city, specialty, categoryId } = req.body as {
    name?: string;
    email?: string;
    password?: string;
    phone?: string;
    role?: string;
    city?: string;
    specialty?: string;
    categoryId?: number;
  };

  if (!name || !email || !password || password.length < 6) {
    res.status(400).json({ error: 'Nama, email, dan password minimal 6 karakter wajib diisi.' });
    return;
  }

  const targetRole: UserRole = role === 'talent' ? 'talent' : 'customer';
  const normalizedEmail = email.trim().toLowerCase();

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    res.status(409).json({ error: 'Email sudah terdaftar.' });
    return;
  }

  const roleRow = db.prepare('SELECT id FROM roles WHERE name = ?').get(targetRole) as { id: number };
  const hash = bcrypt.hashSync(password, 10);

  const userId = db.transaction(() => {
    const insertedUser = db.prepare(
      'INSERT INTO users (role_id, name, email, password_hash, phone) VALUES (?, ?, ?, ?, ?)'
    ).run(roleRow.id, name.trim(), normalizedEmail, hash, phone?.trim() || null);
    const uid = Number(insertedUser.lastInsertRowid);

    if (targetRole === 'talent') {
      const defaultCategory = db.prepare('SELECT id FROM service_categories ORDER BY sort_order ASC LIMIT 1').get() as { id: number };
      const chosenCategory = categoryId || defaultCategory.id;
      const insertedTalent = db.prepare(`
        INSERT INTO talent_profiles (
          user_id, display_name, specialty, category_id, city, bio, experience_years,
          hourly_rate, daily_rate, is_verified, verification_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'pending')
      `).run(
        uid,
        name.trim(),
        specialty?.trim() || 'Kreator Produksi Multimedia',
        chosenCategory,
        city?.trim() || 'Jakarta',
        'Profesional multimedia siap melayani produksi komersial, dokumentasi acara, dan konten digital.',
        3,
        400000,
        2800000
      );
      const tid = Number(insertedTalent.lastInsertRowid);
      db.prepare(
        'INSERT INTO packages (talent_id, name, description, duration_hours, price, deliverables, is_popular) VALUES (?, ?, ?, ?, ?, ?, 1)'
      ).run(tid, 'Standard Production (6 Jam)', 'Paket produksi standar siap tayang.', 6, 2400000, 'File master + edit highlight');
    }

    return uid;
  })();

  const user = getUserPayloadById(userId)!;
  const token = signAuthToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  });
  logAudit(user.id, 'USER_REGISTER', 'users', user.id, `Registered as ${targetRole}`, req.ip);
  res.status(201).json({ token, user });
});

authRouter.post('/login', authLimiter, (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    res.status(400).json({ error: 'Email dan password wajib diisi.' });
    return;
  }

  const row = db.prepare(`
    SELECT u.id, u.password_hash, u.is_active, r.name as role
    FROM users u
    JOIN roles r ON r.id = u.role_id
    WHERE u.email = ?
  `).get(email.trim().toLowerCase()) as {
    id: number;
    password_hash: string;
    is_active: number;
    role: UserRole;
  } | undefined;

  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    res.status(401).json({ error: 'Email atau password salah.' });
    return;
  }

  if (!row.is_active) {
    res.status(403).json({ error: 'Akun Anda sedang dinonaktifkan.' });
    return;
  }

  const user = getUserPayloadById(row.id)!;
  const token = signAuthToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  });
  logAudit(user.id, 'USER_LOGIN', 'users', user.id, `User logged in (${user.role})`, req.ip);
  res.json({ token, user });
});

authRouter.get('/me', requireAuth, (req: AuthedRequest, res) => {
  const user = getUserPayloadById(req.user!.userId);
  if (!user) {
    res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    return;
  }
  res.json({ user });
});

authRouter.put('/profile', requireAuth, (req: AuthedRequest, res) => {
  const { name, phone } = req.body as { name?: string; phone?: string };
  if (!name || name.trim().length < 2) {
    res.status(400).json({ error: 'Nama minimal 2 karakter.' });
    return;
  }
  db.prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?').run(
    name.trim(),
    phone?.trim() || null,
    req.user!.userId
  );
  const user = getUserPayloadById(req.user!.userId);
  res.json({ user });
});
