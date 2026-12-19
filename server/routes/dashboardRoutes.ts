import express from 'express';
import fs from 'fs';
import { db, getDbPath } from '../db';
import { logAudit, requireAuth, requireRole, type AuthedRequest } from '../auth';
import { getStorageStatus, safeUpload } from '../storage';

export const dashboardRouter = express.Router();

// ================= TALENT DASHBOARD =================
dashboardRouter.get('/talent/dashboard', requireAuth, requireRole('talent', 'admin'), (req: AuthedRequest, res) => {
  const talent = db.prepare(`
    SELECT tp.*, sc.name as category_name
    FROM talent_profiles tp
    JOIN service_categories sc ON sc.id = tp.category_id
    WHERE tp.user_id = ?
  `).get(req.user!.userId) as { id: number } | undefined;

  if (!talent) {
    res.status(404).json({ error: 'Profil talent tidak ditemukan untuk akun ini.' });
    return;
  }

  const packages = db.prepare('SELECT * FROM packages WHERE talent_id = ? ORDER BY price ASC').all(talent.id);
  const portfolios = db.prepare('SELECT * FROM portfolios WHERE talent_id = ? ORDER BY created_at DESC').all(talent.id);
  const availability = db.prepare('SELECT * FROM availability WHERE talent_id = ? ORDER BY date ASC, start_time ASC').all(talent.id);
  const commissions = db.prepare(`
    SELECT c.*, b.booking_code, b.event_date, b.status as booking_status
    FROM commissions c
    JOIN bookings b ON b.id = c.booking_id
    WHERE c.talent_id = ?
    ORDER BY c.created_at DESC
  `).all(talent.id);
  const payouts = db.prepare('SELECT * FROM payouts WHERE talent_id = ? ORDER BY created_at DESC').all(talent.id);

  const earningsRow = db.prepare(`
    SELECT
      COALESCE(SUM(CASE WHEN status = 'settled' THEN talent_net_amount ELSE 0 END), 0) as settled_total,
      COALESCE(SUM(CASE WHEN status = 'pending' THEN talent_net_amount ELSE 0 END), 0) as pending_total,
      COALESCE(SUM(CASE WHEN status != 'reversed' THEN commission_amount ELSE 0 END), 0) as total_commission
    FROM commissions
    WHERE talent_id = ?
  `).get(talent.id) as { settled_total: number; pending_total: number; total_commission: number };

  const withdrawnRow = db.prepare(`
    SELECT COALESCE(SUM(CASE WHEN status != 'rejected' THEN amount ELSE 0 END), 0) as withdrawn
    FROM payouts WHERE talent_id = ?
  `).get(talent.id) as { withdrawn: number };

  res.json({
    talent,
    packages,
    portfolios,
    availability,
    commissions,
    payouts,
    earnings: {
      ...earningsRow,
      available_for_payout: Math.max(0, earningsRow.settled_total - withdrawnRow.withdrawn),
    },
  });
});

dashboardRouter.put('/talent/profile', requireAuth, requireRole('talent', 'admin'), (req: AuthedRequest, res) => {
  const talent = db.prepare('SELECT id FROM talent_profiles WHERE user_id = ?').get(req.user!.userId) as { id: number } | undefined;
  if (!talent) {
    res.status(404).json({ error: 'Profil talent tidak ditemukan.' });
    return;
  }

  const {
    displayName,
    specialty,
    city,
    bio,
    experienceYears,
    hourlyRate,
    dailyRate,
    bankName,
    bankAccountNumber,
    bankAccountHolder,
  } = req.body as Record<string, string | number | undefined>;

  db.prepare(`
    UPDATE talent_profiles
    SET display_name = COALESCE(?, display_name),
        specialty = COALESCE(?, specialty),
        city = COALESCE(?, city),
        bio = COALESCE(?, bio),
        experience_years = COALESCE(?, experience_years),
        hourly_rate = COALESCE(?, hourly_rate),
        daily_rate = COALESCE(?, daily_rate),
        bank_name = COALESCE(?, bank_name),
        bank_account_number = COALESCE(?, bank_account_number),
        bank_account_holder = COALESCE(?, bank_account_holder)
    WHERE id = ?
  `).run(
    displayName || null,
    specialty || null,
    city || null,
    bio || null,
    experienceYears ? Number(experienceYears) : null,
    hourlyRate ? Number(hourlyRate) : null,
    dailyRate ? Number(dailyRate) : null,
    bankName || null,
    bankAccountNumber || null,
    bankAccountHolder || null,
    talent.id
  );

  res.json({ ok: true });
});

dashboardRouter.post('/talent/packages', requireAuth, requireRole('talent', 'admin'), (req: AuthedRequest, res) => {
  const talent = db.prepare('SELECT id FROM talent_profiles WHERE user_id = ?').get(req.user!.userId) as { id: number } | undefined;
  if (!talent) {
    res.status(404).json({ error: 'Profil talent tidak ditemukan.' });
    return;
  }

  const { name, description, durationHours, price, deliverables } = req.body as {
    name?: string;
    description?: string;
    durationHours?: number;
    price?: number;
    deliverables?: string;
  };
  if (!name || !durationHours || !price) {
    res.status(400).json({ error: 'Nama paket, durasi, dan harga wajib diisi.' });
    return;
  }

  const ins = db.prepare(
    'INSERT INTO packages (talent_id, name, description, duration_hours, price, deliverables) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(talent.id, name.trim(), description?.trim() || '', Number(durationHours), Number(price), deliverables?.trim() || '');

  res.status(201).json({ id: Number(ins.lastInsertRowid) });
});

dashboardRouter.delete('/talent/packages/:id', requireAuth, requireRole('talent', 'admin'), (req: AuthedRequest, res) => {
  const talent = db.prepare('SELECT id FROM talent_profiles WHERE user_id = ?').get(req.user!.userId) as { id: number } | undefined;
  if (!talent) {
    res.status(404).json({ error: 'Profil talent tidak ditemukan.' });
    return;
  }
  db.prepare('DELETE FROM packages WHERE id = ? AND talent_id = ?').run(Number(req.params.id), talent.id);
  res.json({ ok: true });
});

dashboardRouter.post('/talent/portfolios', requireAuth, requireRole('talent', 'admin'), safeUpload.single('media'), (req: AuthedRequest, res) => {
  const talent = db.prepare('SELECT id FROM talent_profiles WHERE user_id = ?').get(req.user!.userId) as { id: number } | undefined;
  if (!talent) {
    res.status(404).json({ error: 'Profil talent tidak ditemukan.' });
    return;
  }

  const { title, mediaType, mediaUrl, categoryName, clientName } = req.body as {
    title?: string;
    mediaType?: 'image' | 'video';
    mediaUrl?: string;
    categoryName?: string;
    clientName?: string;
  };

  const finalUrl = req.file ? `/uploads/${req.file.filename}` : mediaUrl?.trim();
  if (!title || !finalUrl) {
    res.status(400).json({ error: 'Judul karya dan file atau URL portofolio wajib diisi.' });
    return;
  }
  if (!finalUrl.startsWith('/') && !finalUrl.startsWith('https://') && !finalUrl.startsWith('http://')) {
    res.status(400).json({ error: 'URL media tidak valid.' });
    return;
  }

  const ins = db.prepare(
    'INSERT INTO portfolios (talent_id, title, media_type, media_url, category_name, client_name, year) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(
    talent.id,
    title.trim(),
    mediaType === 'video' ? 'video' : 'image',
    finalUrl,
    categoryName?.trim() || 'Produksi Komersial',
    clientName?.trim() || null,
    new Date().getFullYear()
  );

  res.status(201).json({ id: Number(ins.lastInsertRowid), media_url: finalUrl });
});

dashboardRouter.delete('/talent/portfolios/:id', requireAuth, requireRole('talent', 'admin'), (req: AuthedRequest, res) => {
  const talent = db.prepare('SELECT id FROM talent_profiles WHERE user_id = ?').get(req.user!.userId) as { id: number } | undefined;
  if (!talent) {
    res.status(404).json({ error: 'Profil talent tidak ditemukan.' });
    return;
  }
  db.prepare('DELETE FROM portfolios WHERE id = ? AND talent_id = ?').run(Number(req.params.id), talent.id);
  res.json({ ok: true });
});

dashboardRouter.post('/talent/availability', requireAuth, requireRole('talent', 'admin'), (req: AuthedRequest, res) => {
  const talent = db.prepare('SELECT id FROM talent_profiles WHERE user_id = ?').get(req.user!.userId) as { id: number } | undefined;
  if (!talent) {
    res.status(404).json({ error: 'Profil talent tidak ditemukan.' });
    return;
  }
  const { date, startTime, endTime, status, note } = req.body as {
    date?: string;
    startTime?: string;
    endTime?: string;
    status?: 'available' | 'blocked';
    note?: string;
  };
  if (!date || !startTime || !endTime) {
    res.status(400).json({ error: 'Tanggal dan jam mulai/selesai wajib diisi.' });
    return;
  }
  const ins = db.prepare(
    'INSERT INTO availability (talent_id, date, start_time, end_time, status, note) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(talent.id, date, startTime, endTime, status === 'available' ? 'available' : 'blocked', note?.trim() || null);
  res.status(201).json({ id: Number(ins.lastInsertRowid) });
});

dashboardRouter.delete('/talent/availability/:id', requireAuth, requireRole('talent', 'admin'), (req: AuthedRequest, res) => {
  const talent = db.prepare('SELECT id FROM talent_profiles WHERE user_id = ?').get(req.user!.userId) as { id: number } | undefined;
  if (!talent) {
    res.status(404).json({ error: 'Profil talent tidak ditemukan.' });
    return;
  }
  db.prepare("DELETE FROM availability WHERE id = ? AND talent_id = ? AND status != 'booked'").run(Number(req.params.id), talent.id);
  res.json({ ok: true });
});

dashboardRouter.put('/talent/bookings/:id/decision', requireAuth, requireRole('talent', 'admin'), safeUpload.single('deliverable'), (req: AuthedRequest, res) => {
  const bookingId = Number(req.params.id);
  const talent = db.prepare('SELECT id FROM talent_profiles WHERE user_id = ?').get(req.user!.userId) as { id: number } | undefined;

  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as {
    id: number;
    booking_code: string;
    customer_id: number;
    talent_id: number;
    status: string;
  } | undefined;

  if (!booking) {
    res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    return;
  }
  if (req.user!.role !== 'admin' && (!talent || booking.talent_id !== talent.id)) {
    res.status(403).json({ error: 'Bukan pesanan milik akun talent ini.' });
    return;
  }

  const { action, deliverableUrl, deliverableNotes } = req.body as {
    action?: 'accept' | 'reject' | 'start' | 'complete';
    deliverableUrl?: string;
    deliverableNotes?: string;
  };

  const finalDeliverableUrl = req.file ? `/uploads/${req.file.filename}` : deliverableUrl?.trim() || null;

  db.transaction(() => {
    if (action === 'accept') {
      db.prepare("UPDATE bookings SET status = 'confirmed' WHERE id = ?").run(bookingId);
      db.prepare('INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)').run(
        booking.customer_id,
        'Booking Dikonfirmasi Talent',
        `Pesanan ${booking.booking_code} telah dikonfirmasi oleh talent.`
      );
    } else if (action === 'reject') {
      db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(bookingId);
      db.prepare("UPDATE commissions SET status = 'reversed' WHERE booking_id = ?").run(bookingId);
      db.prepare('DELETE FROM availability WHERE talent_id = ? AND note = ?').run(booking.talent_id, `Booking ${booking.booking_code}`);
      db.prepare('INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)').run(
        booking.customer_id,
        'Booking Dibatalkan Talent',
        `Pesanan ${booking.booking_code} ditolak oleh talent. Silakan pilih talent lain atau ajukan refund.`
      );
    } else if (action === 'start') {
      db.prepare("UPDATE bookings SET status = 'in_progress' WHERE id = ?").run(bookingId);
    } else if (action === 'complete') {
      db.prepare("UPDATE bookings SET status = 'completed', deliverable_url = COALESCE(?, deliverable_url), deliverable_notes = COALESCE(?, deliverable_notes) WHERE id = ?").run(
        finalDeliverableUrl,
        deliverableNotes?.trim() || 'Master file produksi telah diserahkan.',
        bookingId
      );
      db.prepare("UPDATE commissions SET status = 'settled' WHERE booking_id = ?").run(bookingId);
      db.prepare('INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)').run(
        booking.customer_id,
        'Pekerjaan Selesai',
        `Hasil produksi untuk ${booking.booking_code} siap diunduh di Dashboard Customer.`
      );
    }
  })();

  logAudit(req.user!.userId, `TALENT_BOOKING_${(action || '').toUpperCase()}`, 'bookings', bookingId, `Action ${action} on ${booking.booking_code}`, req.ip);
  res.json({ ok: true });
});

dashboardRouter.post('/talent/payouts', requireAuth, requireRole('talent', 'admin'), (req: AuthedRequest, res) => {
  const talent = db.prepare('SELECT * FROM talent_profiles WHERE user_id = ?').get(req.user!.userId) as {
    id: number;
    bank_name: string | null;
    bank_account_number: string | null;
    bank_account_holder: string | null;
  } | undefined;
  if (!talent) {
    res.status(404).json({ error: 'Profil talent tidak ditemukan.' });
    return;
  }
  if (!talent.bank_name || !talent.bank_account_number || !talent.bank_account_holder) {
    res.status(400).json({ error: 'Lengkapi rekening bank pencairan terlebih dahulu.' });
    return;
  }

  const { amount } = req.body as { amount?: number };
  const reqAmount = Math.round(Number(amount || 0));
  if (reqAmount <= 0) {
    res.status(400).json({ error: 'Nominal pencairan harus lebih dari 0.' });
    return;
  }

  const settled = db.prepare("SELECT COALESCE(SUM(talent_net_amount), 0) as s FROM commissions WHERE talent_id = ? AND status = 'settled'").get(talent.id) as { s: number };
  const withdrawn = db.prepare("SELECT COALESCE(SUM(amount), 0) as w FROM payouts WHERE talent_id = ? AND status != 'rejected'").get(talent.id) as { w: number };
  const available = Math.max(0, settled.s - withdrawn.w);

  if (reqAmount > available) {
    res.status(400).json({ error: `Saldo siap cair hanya Rp ${available.toLocaleString('id-ID')}.` });
    return;
  }

  const ins = db.prepare(`
    INSERT INTO payouts (talent_id, amount, bank_name, bank_account_number, bank_account_holder, status)
    VALUES (?, ?, ?, ?, ?, 'requested')
  `).run(talent.id, reqAmount, talent.bank_name, talent.bank_account_number, talent.bank_account_holder);

  res.status(201).json({ id: Number(ins.lastInsertRowid) });
});

// ================= ADMIN DASHBOARD =================
dashboardRouter.get('/admin/overview', requireAuth, requireRole('admin'), (_req, res) => {
  const stats = db.prepare(`
    SELECT
      (SELECT COALESCE(SUM(paid_amount), 0) FROM bookings WHERE payment_status IN ('dp_paid', 'paid')) as total_revenue,
      (SELECT COALESCE(SUM(commission_amount), 0) FROM commissions WHERE status != 'reversed') as total_commissions,
      (SELECT COUNT(*) FROM bookings) as total_bookings,
      (SELECT COUNT(*) FROM talent_profiles WHERE verification_status = 'pending') as pending_talents,
      (SELECT COUNT(*) FROM payments WHERE status = 'awaiting_verification') as pending_payments,
      (SELECT COUNT(*) FROM payouts WHERE status = 'requested') as pending_payouts
  `).get();

  const customers = db.prepare(`
    SELECT u.id, u.name, u.email, u.phone, u.is_active, u.created_at,
           COUNT(b.id) as booking_count,
           COALESCE(SUM(b.paid_amount), 0) as total_spent
    FROM users u
    JOIN roles r ON r.id = u.role_id
    LEFT JOIN bookings b ON b.customer_id = u.id
    WHERE r.name = 'customer'
    GROUP BY u.id
    ORDER BY u.created_at DESC
  `).all();

  const talents = db.prepare(`
    SELECT tp.*, u.name, u.email, u.is_active, sc.name as category_name
    FROM talent_profiles tp
    JOIN users u ON u.id = tp.user_id
    JOIN service_categories sc ON sc.id = tp.category_id
    ORDER BY tp.is_verified ASC, tp.id DESC
  `).all();

  const payments = db.prepare(`
    SELECT p.*, b.booking_code, b.total_amount as booking_total, u.name as customer_name
    FROM payments p
    JOIN bookings b ON b.id = p.booking_id
    JOIN users u ON u.id = b.customer_id
    ORDER BY p.created_at DESC
  `).all();

  const payouts = db.prepare(`
    SELECT py.*, tp.display_name as talent_name
    FROM payouts py
    JOIN talent_profiles tp ON tp.id = py.talent_id
    ORDER BY py.created_at DESC
  `).all();

  const promos = db.prepare('SELECT * FROM promo_codes ORDER BY id DESC').all();
  const categories = db.prepare('SELECT * FROM service_categories ORDER BY sort_order ASC').all();
  const equipment = db.prepare('SELECT * FROM equipment ORDER BY id DESC').all();
  const auditLogs = db.prepare(`
    SELECT a.*, u.email as actor_email
    FROM audit_logs a
    LEFT JOIN users u ON u.id = a.user_id
    ORDER BY a.created_at DESC
    LIMIT 50
  `).all();
  const settingsRows = db.prepare('SELECT key, value FROM settings').all() as Array<{ key: string; value: string }>;
  const settings: Record<string, string> = {};
  settingsRows.forEach((s) => {
    settings[s.key] = s.value;
  });

  res.json({
    stats,
    customers,
    talents,
    payments,
    payouts,
    promos,
    categories,
    equipment,
    auditLogs,
    settings,
    storage: getStorageStatus(),
  });
});

dashboardRouter.put('/admin/talents/:id/verify', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
  const talentId = Number(req.params.id);
  const { status } = req.body as { status?: 'verified' | 'rejected' };
  if (status !== 'verified' && status !== 'rejected') {
    res.status(400).json({ error: 'Status verifikasi harus verified atau rejected.' });
    return;
  }

  db.prepare('UPDATE talent_profiles SET is_verified = ?, verification_status = ? WHERE id = ?').run(
    status === 'verified' ? 1 : 0,
    status,
    talentId
  );
  logAudit(req.user!.userId, 'ADMIN_VERIFY_TALENT', 'talent_profiles', talentId, `Set verification status to ${status}`, req.ip);
  res.json({ ok: true });
});

dashboardRouter.put('/admin/payments/:id/verify', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
  const paymentId = Number(req.params.id);
  const { action } = req.body as { action?: 'approve' | 'reject' };
  const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId) as {
    id: number;
    booking_id: number;
    amount: number;
    status: string;
  } | undefined;

  if (!payment) {
    res.status(404).json({ error: 'Pembayaran tidak ditemukan.' });
    return;
  }

  db.transaction(() => {
    if (action === 'approve') {
      if (payment.status === 'verified') return;
      db.prepare("UPDATE payments SET status = 'verified', verified_by = ?, verified_at = datetime('now') WHERE id = ?").run(
        req.user!.userId,
        paymentId
      );
      const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(payment.booking_id) as {
        id: number;
        customer_id: number;
        booking_code: string;
        total_amount: number;
        paid_amount: number;
        status: string;
      };
      const newPaid = Math.min(booking.total_amount, booking.paid_amount + payment.amount);
      const fullyPaid = newPaid >= booking.total_amount;
      const newPayStatus = fullyPaid ? 'paid' : 'dp_paid';
      const newBookingStatus = booking.status === 'pending_payment' || booking.status === 'pending_verification' ? 'awaiting_talent' : booking.status;

      db.prepare('UPDATE bookings SET paid_amount = ?, payment_status = ?, status = ? WHERE id = ?').run(
        newPaid,
        newPayStatus,
        newBookingStatus,
        booking.id
      );
      db.prepare('UPDATE invoices SET paid_amount = ?, balance_due = ?, status = ? WHERE booking_id = ?').run(
        newPaid,
        Math.max(0, booking.total_amount - newPaid),
        fullyPaid ? 'paid' : 'partial',
        booking.id
      );
      db.prepare('INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)').run(
        booking.customer_id,
        'Transfer Disetujui Admin',
        `Pembayaran transfer bank untuk ${booking.booking_code} telah disetujui.`
      );
    } else {
      db.prepare("UPDATE payments SET status = 'rejected', verified_by = ?, verified_at = datetime('now') WHERE id = ?").run(
        req.user!.userId,
        paymentId
      );
      db.prepare("UPDATE bookings SET payment_status = 'unpaid', status = 'pending_payment' WHERE id = ? AND paid_amount = 0").run(
        payment.booking_id
      );
    }
  })();

  logAudit(req.user!.userId, 'ADMIN_VERIFY_PAYMENT', 'payments', paymentId, `Payment ${action}`, req.ip);
  res.json({ ok: true });
});

dashboardRouter.put('/admin/payouts/:id', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
  const payoutId = Number(req.params.id);
  const { status, referenceNote } = req.body as { status?: 'paid' | 'rejected'; referenceNote?: string };
  if (status !== 'paid' && status !== 'rejected') {
    res.status(400).json({ error: 'Status payout tidak valid.' });
    return;
  }
  db.prepare("UPDATE payouts SET status = ?, reference_note = ?, paid_at = CASE WHEN ? = 'paid' THEN datetime('now') ELSE paid_at END WHERE id = ?").run(
    status,
    referenceNote?.trim() || null,
    status,
    payoutId
  );
  logAudit(req.user!.userId, 'ADMIN_PAYOUT_UPDATE', 'payouts', payoutId, `Set payout ${status}`, req.ip);
  res.json({ ok: true });
});

dashboardRouter.post('/admin/promos', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
  const { code, discountType, discountValue, maxDiscount, minOrder, usageLimit, expiresAt } = req.body as {
    code?: string;
    discountType?: 'percent' | 'fixed';
    discountValue?: number;
    maxDiscount?: number | null;
    minOrder?: number;
    usageLimit?: number;
    expiresAt?: string;
  };
  if (!code || !discountValue) {
    res.status(400).json({ error: 'Kode dan nilai diskon wajib diisi.' });
    return;
  }
  try {
    const ins = db.prepare(`
      INSERT INTO promo_codes (code, discount_type, discount_value, max_discount, min_order, usage_limit, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      code.trim().toUpperCase(),
      discountType === 'fixed' ? 'fixed' : 'percent',
      Number(discountValue),
      maxDiscount ? Number(maxDiscount) : null,
      Number(minOrder || 0),
      Number(usageLimit || 100),
      expiresAt || null
    );
    logAudit(req.user!.userId, 'ADMIN_CREATE_PROMO', 'promo_codes', Number(ins.lastInsertRowid), `Created promo ${code.toUpperCase()}`, req.ip);
    res.status(201).json({ id: Number(ins.lastInsertRowid) });
  } catch {
    res.status(409).json({ error: 'Kode promo sudah ada.' });
  }
});

dashboardRouter.put('/admin/promos/:id/toggle', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
  db.prepare('UPDATE promo_codes SET is_active = CASE WHEN is_active = 1 THEN 0 ELSE 1 END WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

dashboardRouter.post('/admin/equipment', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
  const { name, category, brand, specs, dailyRate, stockQty } = req.body as {
    name?: string;
    category?: string;
    brand?: string;
    specs?: string;
    dailyRate?: number;
    stockQty?: number;
  };
  if (!name || !category || !dailyRate) {
    res.status(400).json({ error: 'Nama alat, kategori, dan tarif harian wajib diisi.' });
    return;
  }
  const ins = db.prepare(
    'INSERT INTO equipment (name, category, brand, specs, daily_rate, stock_qty, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(
    name.trim(),
    category.trim(),
    brand?.trim() || 'Pro Gear',
    specs?.trim() || 'Siap pakai untuk produksi komersial',
    Number(dailyRate),
    Number(stockQty || 1),
    '/src/assets/images/equipment_cinema_kit_1797435545760.jpg'
  );
  res.status(201).json({ id: Number(ins.lastInsertRowid) });
});

dashboardRouter.put('/admin/settings', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
  const allowedKeys = [
    'platform_name',
    'tagline',
    'platform_fee_rate',
    'commission_rate',
    'default_dp_percent',
    'bank_name',
    'bank_account_number',
    'bank_account_holder',
  ];
  const stmt = db.prepare("INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))");
  const body = req.body as Record<string, string | number>;
  db.transaction(() => {
    for (const k of allowedKeys) {
      if (body[k] !== undefined) {
        stmt.run(k, String(body[k]));
      }
    }
  })();
  logAudit(req.user!.userId, 'ADMIN_UPDATE_SETTINGS', 'settings', 'global', 'Updated platform settings', req.ip);
  res.json({ ok: true });
});

dashboardRouter.get('/admin/backup', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
  const dbFile = getDbPath();
  if (!fs.existsSync(dbFile)) {
    res.status(404).json({ error: 'File database tidak ditemukan.' });
    return;
  }
  logAudit(req.user!.userId, 'ADMIN_DB_BACKUP', 'database', 'sqlite', 'Downloaded SQLite backup', req.ip);
  res.download(dbFile, `acaravia-backup-${new Date().toISOString().slice(0, 10)}.db`);
});
