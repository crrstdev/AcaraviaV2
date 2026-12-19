import express from 'express';
import { db } from '../db';
import { slotsOverlap } from '../../src/lib/bookingMath';

export const marketplaceRouter = express.Router();

marketplaceRouter.get('/categories', (_req, res) => {
  const categories = db.prepare(
    'SELECT id, slug, name, description, starting_price, icon_name, sort_order FROM service_categories ORDER BY sort_order ASC'
  ).all();
  res.json({ categories });
});

marketplaceRouter.get('/talents', (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const maxPrice = Number(req.query.maxPrice || 0);
  const minRating = Number(req.query.minRating || 0);
  const date = typeof req.query.date === 'string' ? req.query.date.trim() : '';
  const includeUnverified = req.query.includeUnverified === '1';

  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(24, Math.max(1, Number(req.query.limit || 6)));

  const whereClauses: string[] = ['u.is_active = 1'];
  const params: Array<string | number> = [];

  if (!includeUnverified) {
    whereClauses.push('tp.is_verified = 1');
  }
  if (category && category !== 'all') {
    whereClauses.push('sc.slug = ?');
    params.push(category);
  }
  if (city && city !== 'all') {
    whereClauses.push('LOWER(tp.city) = LOWER(?)');
    params.push(city);
  }
  if (maxPrice > 0) {
    whereClauses.push('tp.hourly_rate <= ?');
    params.push(maxPrice);
  }
  if (minRating > 0) {
    whereClauses.push('tp.rating_avg >= ?');
    params.push(minRating);
  }
  if (search) {
    whereClauses.push('(LOWER(tp.display_name) LIKE ? OR LOWER(tp.specialty) LIKE ? OR LOWER(tp.city) LIKE ? OR LOWER(sc.name) LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like, like);
  }

  const sql = `
    SELECT tp.*, u.name, u.email, u.avatar_url,
           sc.name as category_name, sc.slug as category_slug
    FROM talent_profiles tp
    JOIN users u ON u.id = tp.user_id
    JOIN service_categories sc ON sc.id = tp.category_id
    WHERE ${whereClauses.join(' AND ')}
    ORDER BY tp.is_verified DESC, tp.rating_avg DESC, tp.review_count DESC, tp.id ASC
  `;

  let rows = db.prepare(sql).all(...params) as Array<Record<string, unknown> & { id: number }>;

  // Filter out talents fully blocked on requested date
  if (date) {
    const blockedRows = db.prepare(
      "SELECT talent_id, start_time, end_time FROM availability WHERE date = ? AND status IN ('blocked', 'booked')"
    ).all(date) as Array<{ talent_id: number; start_time: string; end_time: string }>;

    const fullDayBlocked = new Set(
      blockedRows
        .filter((b) => b.start_time <= '09:00' && b.end_time >= '17:00')
        .map((b) => b.talent_id)
    );
    rows = rows.filter((t) => !fullDayBlocked.has(t.id));
  }

  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const paged = rows.slice(start, start + limit);

  const pkgStmt = db.prepare('SELECT * FROM packages WHERE talent_id = ? ORDER BY price ASC');
  const portfolioStmt = db.prepare('SELECT * FROM portfolios WHERE talent_id = ? ORDER BY id DESC');

  const talents = paged.map((t) => ({
    ...t,
    packages: pkgStmt.all(t.id),
    portfolios: portfolioStmt.all(t.id),
  }));

  res.json({
    talents,
    pagination: {
      page: safePage,
      limit,
      total,
      totalPages,
    },
  });
});

marketplaceRouter.get('/talents/:id', (req, res) => {
  const talentId = Number(req.params.id);
  const talent = db.prepare(`
    SELECT tp.*, u.name, u.email, u.avatar_url,
           sc.name as category_name, sc.slug as category_slug
    FROM talent_profiles tp
    JOIN users u ON u.id = tp.user_id
    JOIN service_categories sc ON sc.id = tp.category_id
    WHERE tp.id = ?
  `).get(talentId);

  if (!talent) {
    res.status(404).json({ error: 'Talent tidak ditemukan.' });
    return;
  }

  const packages = db.prepare('SELECT * FROM packages WHERE talent_id = ? ORDER BY price ASC').all(talentId);
  const portfolios = db.prepare('SELECT * FROM portfolios WHERE talent_id = ? ORDER BY id DESC').all(talentId);
  const availability = db.prepare('SELECT * FROM availability WHERE talent_id = ? ORDER BY date ASC, start_time ASC').all(talentId);
  const reviews = db.prepare(`
    SELECT r.*, u.name as customer_name
    FROM reviews r
    JOIN users u ON u.id = r.customer_id
    WHERE r.talent_id = ?
    ORDER BY r.created_at DESC
  `).all(talentId);

  const bookedSlots = db.prepare(`
    SELECT event_date as date, start_time, duration_hours
    FROM bookings
    WHERE talent_id = ? AND status NOT IN ('cancelled', 'refunded')
  `).all(talentId);

  res.json({
    talent: {
      ...(talent as object),
      packages,
      portfolios,
      availability,
      reviews,
      bookedSlots,
    },
  });
});

marketplaceRouter.post('/talents/:id/check-availability', (req, res) => {
  const talentId = Number(req.params.id);
  const { date, startTime, durationHours } = req.body as {
    date?: string;
    startTime?: string;
    durationHours?: number;
  };

  if (!date || !startTime || !durationHours) {
    res.status(400).json({ error: 'Tanggal, jam mulai, dan durasi diperlukan.' });
    return;
  }

  const existingBookings = db.prepare(`
    SELECT booking_code, event_date, start_time, duration_hours
    FROM bookings
    WHERE talent_id = ? AND event_date = ? AND status NOT IN ('cancelled', 'refunded')
  `).all(talentId, date) as Array<{
    booking_code: string;
    event_date: string;
    start_time: string;
    duration_hours: number;
  }>;

  const conflictBooking = existingBookings.find((b) =>
    slotsOverlap(
      { date: b.event_date, startTime: b.start_time, durationHours: b.duration_hours },
      { date, startTime, durationHours: Number(durationHours) }
    )
  );

  if (conflictBooking) {
    res.json({
      available: false,
      reason: `Bentrok dengan jadwal pesanan lain pada ${conflictBooking.event_date} pukul ${conflictBooking.start_time}.`,
    });
    return;
  }

  const blocked = db.prepare(
    "SELECT start_time, end_time, note FROM availability WHERE talent_id = ? AND date = ? AND status = 'blocked'"
  ).all(talentId, date) as Array<{ start_time: string; end_time: string; note: string | null }>;

  for (const slot of blocked) {
    const [sh, sm] = slot.start_time.split(':').map(Number);
    const [eh, em] = slot.end_time.split(':').map(Number);
    const dur = Math.max(1, (eh * 60 + em - (sh * 60 + sm)) / 60);
    if (
      slotsOverlap(
        { date, startTime: slot.start_time, durationHours: dur },
        { date, startTime, durationHours: Number(durationHours) }
      )
    ) {
      res.json({
        available: false,
        reason: slot.note ? `Talent tidak tersedia (${slot.note}).` : 'Talent memblokir jadwal pada jam tersebut.',
      });
      return;
    }
  }

  res.json({ available: true });
});

marketplaceRouter.get('/equipment', (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const items = category && category !== 'all'
    ? db.prepare('SELECT * FROM equipment WHERE is_active = 1 AND category = ? ORDER BY id ASC').all(category)
    : db.prepare('SELECT * FROM equipment WHERE is_active = 1 ORDER BY id ASC').all();
  res.json({ equipment: items });
});

marketplaceRouter.post('/promo/validate', (req, res) => {
  const { code, subtotal } = req.body as { code?: string; subtotal?: number };
  if (!code) {
    res.status(400).json({ error: 'Kode promo wajib diisi.' });
    return;
  }
  const promo = db.prepare('SELECT * FROM promo_codes WHERE UPPER(code) = UPPER(?) AND is_active = 1').get(code.trim()) as {
    id: number;
    code: string;
    discount_type: 'percent' | 'fixed';
    discount_value: number;
    max_discount: number | null;
    min_order: number;
    usage_limit: number;
    used_count: number;
    expires_at: string | null;
  } | undefined;

  if (!promo) {
    res.status(404).json({ error: 'Kode promo tidak ditemukan atau tidak aktif.' });
    return;
  }
  if (promo.used_count >= promo.usage_limit) {
    res.status(400).json({ error: 'Kuota kode promo telah habis.' });
    return;
  }
  if (promo.expires_at && new Date(promo.expires_at) < new Date()) {
    res.status(400).json({ error: 'Kode promo sudah kedaluwarsa.' });
    return;
  }
  if ((subtotal || 0) < promo.min_order) {
    res.status(400).json({ error: `Minimum transaksi Rp ${promo.min_order.toLocaleString('id-ID')} untuk kode promo ini.` });
    return;
  }

  res.json({ promo });
});

marketplaceRouter.get('/settings/public', (_req, res) => {
  const rows = db.prepare('SELECT key, value FROM settings').all() as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  rows.forEach((r) => {
    map[r.key] = r.value;
  });
  res.json({
    platform_name: map.platform_name || 'ACARAVIA.COM',
    tagline: map.tagline || 'Capture Every Moment. Create Every Story.',
    platform_fee_rate: Number(map.platform_fee_rate || 0.05),
    commission_rate: Number(map.commission_rate || 0.12),
    default_dp_percent: Number(map.default_dp_percent || 30),
    bank_name: map.bank_name || 'BCA',
    bank_account_number: map.bank_account_number || '5420-8891-20',
    bank_account_holder: map.bank_account_holder || 'PT Acaravia Kreasi Nusantara',
  });
});
