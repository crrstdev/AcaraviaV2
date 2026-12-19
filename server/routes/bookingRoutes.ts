import crypto from 'crypto';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { db } from '../db';
import { logAudit, requireAuth, type AuthedRequest } from '../auth';
import { safeUpload } from '../storage';
import {
  calculateBookingPricing,
  calculateRefundPolicyAmount,
  slotsOverlap,
} from '../../src/lib/bookingMath';

export const bookingRouter = express.Router();

const bookingLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Terlalu banyak permintaan transaksi. Coba lagi sebentar.' },
});

const SANDBOX_WEBHOOK_HMAC_KEY = crypto.randomBytes(32).toString('hex');

function getSettingNumber(key: string, fallback: number): number {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
  const parsed = row ? Number(row.value) : NaN;
  return Number.isFinite(parsed) ? parsed : fallback;
}

function hydrateBooking(bookingId: number) {
  const booking = db.prepare(`
    SELECT b.*,
           u.name as customer_name, u.email as customer_email,
           tp.display_name as talent_name, tp.city as talent_city,
           sc.name as category_name,
           p.name as package_name
    FROM bookings b
    JOIN users u ON u.id = b.customer_id
    JOIN talent_profiles tp ON tp.id = b.talent_id
    JOIN service_categories sc ON sc.id = b.category_id
    LEFT JOIN packages p ON p.id = b.package_id
    WHERE b.id = ?
  `).get(bookingId) as Record<string, unknown> | undefined;

  if (!booking) return null;

  const items = db.prepare('SELECT * FROM booking_items WHERE booking_id = ?').all(bookingId);
  const payments = db.prepare('SELECT id, booking_id, order_id, method, payment_plan, amount, status, proof_url, bank_sender_name, verified_by, verified_at, created_at FROM payments WHERE booking_id = ? ORDER BY created_at DESC').all(bookingId);
  const invoice = db.prepare('SELECT * FROM invoices WHERE booking_id = ?').get(bookingId) || null;
  const review = db.prepare('SELECT * FROM reviews WHERE booking_id = ?').get(bookingId) || null;

  return {
    ...booking,
    items,
    payments,
    invoice,
    review,
  };
}

function assertBookingAccess(bookingId: number, req: AuthedRequest): { ok: true; booking: Record<string, unknown> } | { ok: false; code: number; msg: string } {
  const row = db.prepare(`
    SELECT b.*, tp.user_id as talent_user_id
    FROM bookings b
    JOIN talent_profiles tp ON tp.id = b.talent_id
    WHERE b.id = ?
  `).get(bookingId) as (Record<string, unknown> & { customer_id: number; talent_user_id: number }) | undefined;

  if (!row) {
    return { ok: false, code: 404, msg: 'Pesanan tidak ditemukan.' };
  }
  const user = req.user!;
  if (user.role === 'admin' || row.customer_id === user.userId || row.talent_user_id === user.userId) {
    return { ok: true, booking: row };
  }
  return { ok: false, code: 403, msg: 'Anda tidak memiliki akses ke pesanan ini.' };
}

bookingRouter.post('/bookings', requireAuth, bookingLimiter, (req: AuthedRequest, res) => {
  const {
    talentId,
    categoryId,
    packageId,
    jobLocation,
    eventDate,
    startTime,
    durationHours,
    equipmentSelections,
    paymentPlan,
    promoCode,
    notes,
  } = req.body as {
    talentId?: number;
    categoryId?: number;
    packageId?: number | null;
    jobLocation?: string;
    eventDate?: string;
    startTime?: string;
    durationHours?: number;
    equipmentSelections?: Array<{ equipmentId: number; quantity: number }>;
    paymentPlan?: 'dp' | 'full';
    promoCode?: string | null;
    notes?: string;
  };

  if (!talentId || !categoryId || !jobLocation || !eventDate || !startTime || !durationHours) {
    res.status(400).json({ error: 'Data booking belum lengkap (talent, kategori, lokasi, tanggal, jam, durasi).' });
    return;
  }

  const parsedDuration = Math.max(1, Math.min(48, Math.round(Number(durationHours))));
  const chosenPlan = paymentPlan === 'full' ? 'full' : 'dp';

  try {
    const createdBookingId = db.transaction(() => {
      const talent = db.prepare('SELECT * FROM talent_profiles WHERE id = ?').get(talentId) as {
        id: number;
        user_id: number;
        display_name: string;
        hourly_rate: number;
      } | undefined;
      if (!talent) {
        throw new Error('TALENT_NOT_FOUND');
      }

      // Server-side double-booking conflict detection
      const existing = db.prepare(`
        SELECT booking_code, event_date, start_time, duration_hours
        FROM bookings
        WHERE talent_id = ? AND event_date = ? AND status NOT IN ('cancelled', 'refunded')
      `).all(talentId, eventDate) as Array<{
        booking_code: string;
        event_date: string;
        start_time: string;
        duration_hours: number;
      }>;

      const conflict = existing.find((b) =>
        slotsOverlap(
          { date: b.event_date, startTime: b.start_time, durationHours: b.duration_hours },
          { date: eventDate, startTime, durationHours: parsedDuration }
        )
      );
      if (conflict) {
        throw new Error(`SCHEDULE_CONFLICT:${conflict.booking_code} (${conflict.start_time})`);
      }

      const blockedSlots = db.prepare(
        "SELECT start_time, end_time, note FROM availability WHERE talent_id = ? AND date = ? AND status = 'blocked'"
      ).all(talentId, eventDate) as Array<{ start_time: string; end_time: string; note: string | null }>;

      for (const slot of blockedSlots) {
        const [sh, sm] = slot.start_time.split(':').map(Number);
        const [eh, em] = slot.end_time.split(':').map(Number);
        const dur = Math.max(1, (eh * 60 + em - (sh * 60 + sm)) / 60);
        if (slotsOverlap({ date: eventDate, startTime: slot.start_time, durationHours: dur }, { date: eventDate, startTime, durationHours: parsedDuration })) {
          throw new Error(`TALENT_BLOCKED:${slot.note || 'Jadwal diblokir talent'}`);
        }
      }

      let pkg: { id: number; name: string; price: number; duration_hours: number } | undefined;
      if (packageId) {
        pkg = db.prepare('SELECT id, name, price, duration_hours FROM packages WHERE id = ? AND talent_id = ?').get(packageId, talentId) as {
          id: number;
          name: string;
          price: number;
          duration_hours: number;
        } | undefined;
      }

      const resolvedEquip: Array<{ id: number; name: string; dailyRate: number; quantity: number }> = [];
      for (const sel of equipmentSelections || []) {
        const qty = Math.max(1, Math.round(Number(sel.quantity || 1)));
        const eq = db.prepare('SELECT id, name, daily_rate, stock_qty FROM equipment WHERE id = ? AND is_active = 1').get(sel.equipmentId) as {
          id: number;
          name: string;
          daily_rate: number;
          stock_qty: number;
        } | undefined;
        if (eq) {
          if (qty > eq.stock_qty) {
            throw new Error(`EQUIPMENT_OUT_OF_STOCK:${eq.name}`);
          }
          resolvedEquip.push({ id: eq.id, name: eq.name, dailyRate: eq.daily_rate, quantity: qty });
        }
      }

      const platformFeeRate = getSettingNumber('platform_fee_rate', 0.05);
      const commissionRate = getSettingNumber('commission_rate', 0.12);
      const dpPercent = getSettingNumber('default_dp_percent', 30);

      // Preliminary subtotal for promo min-order check
      const preCalc = calculateBookingPricing({
        baseRate: talent.hourly_rate,
        durationHours: parsedDuration,
        packagePrice: pkg?.price || null,
        packageDurationHours: pkg?.duration_hours || null,
        equipmentItems: resolvedEquip.map((e) => ({ dailyRate: e.dailyRate, quantity: e.quantity })),
        platformFeeRate,
        commissionRate,
        dpPercent,
        promo: null,
      });

      let appliedPromo: {
        id: number;
        code: string;
        discount_type: 'percent' | 'fixed';
        discount_value: number;
        max_discount: number | null;
        min_order: number;
        usage_limit: number;
        used_count: number;
      } | undefined;

      if (promoCode && promoCode.trim().length > 0) {
        appliedPromo = db.prepare('SELECT * FROM promo_codes WHERE UPPER(code) = UPPER(?) AND is_active = 1').get(promoCode.trim()) as typeof appliedPromo;
        if (!appliedPromo || appliedPromo.used_count >= appliedPromo.usage_limit || preCalc.subtotal < appliedPromo.min_order) {
          appliedPromo = undefined;
        } else {
          db.prepare('UPDATE promo_codes SET used_count = used_count + 1 WHERE id = ?').run(appliedPromo.id);
        }
      }

      const pricing = calculateBookingPricing({
        baseRate: talent.hourly_rate,
        durationHours: parsedDuration,
        packagePrice: pkg?.price || null,
        packageDurationHours: pkg?.duration_hours || null,
        equipmentItems: resolvedEquip.map((e) => ({ dailyRate: e.dailyRate, quantity: e.quantity })),
        platformFeeRate,
        commissionRate,
        dpPercent,
        promo: appliedPromo
          ? {
              discountType: appliedPromo.discount_type,
              discountValue: appliedPromo.discount_value,
              maxDiscount: appliedPromo.max_discount,
              minOrder: appliedPromo.min_order,
            }
          : null,
      });

      const bookingCode = `ACV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

      const insertBooking = db.prepare(`
        INSERT INTO bookings (
          booking_code, customer_id, talent_id, category_id, package_id, job_location,
          event_date, start_time, duration_hours, notes, payment_plan, subtotal,
          discount_amount, platform_fee, total_amount, dp_amount, paid_amount,
          commission_rate, commission_amount, talent_net_amount, promo_code,
          status, payment_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, 'pending_payment', 'unpaid')
      `).run(
        bookingCode,
        req.user!.userId,
        talentId,
        categoryId,
        pkg?.id || null,
        jobLocation.trim(),
        eventDate,
        startTime,
        parsedDuration,
        notes?.trim() || null,
        chosenPlan,
        pricing.subtotal,
        pricing.discountAmount,
        pricing.platformFee,
        pricing.totalAmount,
        pricing.dpAmount,
        commissionRate,
        pricing.commissionAmount,
        pricing.talentNetAmount,
        appliedPromo?.code || null
      );

      const bookingId = Number(insertBooking.lastInsertRowid);

      const insertItem = db.prepare(
        'INSERT INTO booking_items (booking_id, item_type, reference_id, title, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?, ?, ?)'
      );
      if (pkg) {
        insertItem.run(bookingId, 'package', pkg.id, pkg.name, 1, pkg.price, pkg.price);
        if (pricing.overtimeHours > 0) {
          insertItem.run(bookingId, 'service', talentId, `Overtime Produksi (${pricing.overtimeHours} jam)`, pricing.overtimeHours, talent.hourly_rate, pricing.overtimeAmount);
        }
      } else {
        insertItem.run(bookingId, 'service', talentId, `Jasa ${talent.display_name} (${parsedDuration} jam)`, parsedDuration, talent.hourly_rate, pricing.serviceSubtotal);
      }

      const eqDays = Math.max(1, Math.ceil(parsedDuration / 12));
      for (const eq of resolvedEquip) {
        insertItem.run(bookingId, 'equipment', eq.id, `${eq.name} (${eqDays} hari)`, eq.quantity, eq.dailyRate * eqDays, eq.dailyRate * eqDays * eq.quantity);
      }

      const invoiceNum = `INV/ACV/${new Date().getFullYear()}/${bookingId.toString().padStart(4, '0')}`;
      db.prepare(`
        INSERT INTO invoices (booking_id, invoice_number, due_date, subtotal, discount_amount, platform_fee, total_amount, paid_amount, balance_due, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 'unpaid')
      `).run(bookingId, invoiceNum, eventDate, pricing.subtotal, pricing.discountAmount, pricing.platformFee, pricing.totalAmount, pricing.totalAmount);

      db.prepare(`
        INSERT INTO commissions (booking_id, talent_id, gross_amount, commission_rate, commission_amount, talent_net_amount, status)
        VALUES (?, ?, ?, ?, ?, ?, 'pending')
      `).run(bookingId, talentId, pricing.subtotal - pricing.discountAmount, commissionRate, pricing.commissionAmount, pricing.talentNetAmount);

      // Lock schedule slot in availability table
      const [sh, sm] = startTime.split(':').map(Number);
      const endTotalMins = sh * 60 + sm + parsedDuration * 60;
      const endH = String(Math.min(23, Math.floor(endTotalMins / 60))).padStart(2, '0');
      const endM = String(endTotalMins % 60).padStart(2, '0');
      db.prepare(
        "INSERT INTO availability (talent_id, date, start_time, end_time, status, note) VALUES (?, ?, ?, ?, 'booked', ?)"
      ).run(talentId, eventDate, startTime, `${endH}:${endM}`, `Booking ${bookingCode}`);

      db.prepare(
        'INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)'
      ).run(talent.user_id, 'Permintaan Booking Baru', `Pesanan ${bookingCode} untuk tanggal ${eventDate} sedang menunggu pembayaran klien.`);

      return bookingId;
    })();

    logAudit(req.user!.userId, 'BOOKING_CREATED', 'bookings', createdBookingId, `Created booking #${createdBookingId}`, req.ip);
    res.status(201).json({ booking: hydrateBooking(createdBookingId) });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal membuat pesanan';
    if (msg.startsWith('SCHEDULE_CONFLICT:')) {
      res.status(409).json({ error: `Jadwal bentrok! Talent sudah terpesan pada slot tersebut (${msg.split(':')[1]}).` });
      return;
    }
    if (msg.startsWith('TALENT_BLOCKED:')) {
      res.status(409).json({ error: `Talent tidak tersedia pada tanggal/jam tersebut: ${msg.split(':')[1]}` });
      return;
    }
    if (msg.startsWith('EQUIPMENT_OUT_OF_STOCK:')) {
      res.status(400).json({ error: `Stok alat tidak mencukupi: ${msg.split(':')[1]}` });
      return;
    }
    if (msg === 'TALENT_NOT_FOUND') {
      res.status(404).json({ error: 'Talent tidak ditemukan.' });
      return;
    }
    res.status(500).json({ error: 'Terjadi kesalahan saat memproses booking.' });
  }
});

bookingRouter.get('/bookings', requireAuth, (req: AuthedRequest, res) => {
  const user = req.user!;
  let rows: Array<{ id: number }>;

  if (user.role === 'admin') {
    rows = db.prepare('SELECT id FROM bookings ORDER BY created_at DESC').all() as Array<{ id: number }>;
  } else if (user.role === 'talent') {
    const talent = db.prepare('SELECT id FROM talent_profiles WHERE user_id = ?').get(user.userId) as { id: number } | undefined;
    rows = talent
      ? (db.prepare('SELECT id FROM bookings WHERE talent_id = ? OR customer_id = ? ORDER BY created_at DESC').all(talent.id, user.userId) as Array<{ id: number }>)
      : (db.prepare('SELECT id FROM bookings WHERE customer_id = ? ORDER BY created_at DESC').all(user.userId) as Array<{ id: number }>);
  } else {
    rows = db.prepare('SELECT id FROM bookings WHERE customer_id = ? ORDER BY created_at DESC').all(user.userId) as Array<{ id: number }>;
  }

  const bookings = rows.map((r) => hydrateBooking(r.id)).filter(Boolean);
  res.json({ bookings });
});

bookingRouter.get('/bookings/:id', requireAuth, (req: AuthedRequest, res) => {
  const bookingId = Number(req.params.id);
  const access = assertBookingAccess(bookingId, req);
  if (!access.ok) {
    res.status(access.code).json({ error: access.msg });
    return;
  }
  res.json({ booking: hydrateBooking(bookingId) });
});

bookingRouter.post('/bookings/:id/payments/initiate', requireAuth, bookingLimiter, (req: AuthedRequest, res) => {
  const bookingId = Number(req.params.id);
  const access = assertBookingAccess(bookingId, req);
  if (!access.ok) {
    res.status(access.code).json({ error: access.msg });
    return;
  }

  const booking = access.booking as {
    id: number;
    booking_code: string;
    total_amount: number;
    dp_amount: number;
    paid_amount: number;
    payment_plan: 'dp' | 'full';
    status: string;
  };

  const { method, paymentPlan } = req.body as { method?: 'midtrans' | 'bank_transfer'; paymentPlan?: 'dp' | 'full' };
  const chosenMethod = method === 'bank_transfer' ? 'bank_transfer' : 'midtrans';
  const remaining = Math.max(0, booking.total_amount - booking.paid_amount);
  if (remaining <= 0) {
    res.status(400).json({ error: 'Tagihan pesanan ini sudah lunas.' });
    return;
  }

  let amountToPay = remaining;
  let plan: 'dp' | 'full' = 'full';
  if (booking.paid_amount === 0 && (paymentPlan || booking.payment_plan) === 'dp') {
    amountToPay = booking.dp_amount;
    plan = 'dp';
  }

  const orderId = `ORD-${booking.booking_code}-${Date.now().toString().slice(-5)}`;
  const grossAmount = String(amountToPay);
  const statusCode = '200';
  const midtransKey = process.env.MIDTRANS_SERVER_KEY?.trim();

  const signatureKey = midtransKey
    ? crypto.createHash('sha512').update(`${orderId}${statusCode}${grossAmount}${midtransKey}`).digest('hex')
    : crypto.createHmac('sha256', SANDBOX_WEBHOOK_HMAC_KEY).update(`${orderId}:${statusCode}:${grossAmount}`).digest('hex');

  db.prepare(`
    INSERT INTO payments (booking_id, order_id, method, payment_plan, amount, status, gateway_signature)
    VALUES (?, ?, ?, ?, ?, 'pending', ?)
  `).run(bookingId, orderId, chosenMethod, plan, amountToPay, signatureKey);

  res.status(201).json({
    payment: {
      order_id: orderId,
      method: chosenMethod,
      payment_plan: plan,
      amount: amountToPay,
      status_code: statusCode,
      gross_amount: grossAmount,
      signature_key: signatureKey,
      mode: midtransKey ? 'midtrans_live' : 'midtrans_sandbox_webhook',
    },
  });
});

// Server-side verified Midtrans webhook (never trust frontend redirect alone)
bookingRouter.post('/payments/midtrans/webhook', (req, res) => {
  const { order_id, status_code, gross_amount, transaction_status, signature_key } = req.body as {
    order_id?: string;
    status_code?: string;
    gross_amount?: string;
    transaction_status?: string;
    signature_key?: string;
  };

  if (!order_id || !status_code || !gross_amount || !signature_key) {
    res.status(400).json({ error: 'Payload webhook Midtrans tidak lengkap.' });
    return;
  }

  const payment = db.prepare('SELECT * FROM payments WHERE order_id = ?').get(order_id) as {
    id: number;
    booking_id: number;
    amount: number;
    payment_plan: 'dp' | 'full';
    status: string;
    gateway_signature: string | null;
  } | undefined;

  if (!payment) {
    res.status(404).json({ error: 'Order ID pembayaran tidak ditemukan.' });
    return;
  }

  const midtransKey = process.env.MIDTRANS_SERVER_KEY?.trim();
  const expectedSig = midtransKey
    ? crypto.createHash('sha512').update(`${order_id}${status_code}${gross_amount}${midtransKey}`).digest('hex')
    : crypto.createHmac('sha256', SANDBOX_WEBHOOK_HMAC_KEY).update(`${order_id}:${status_code}:${gross_amount}`).digest('hex');

  const sigBuf = Buffer.from(signature_key);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    logAudit(null, 'WEBHOOK_SIGNATURE_REJECTED', 'payments', payment.id, `Invalid Midtrans signature for ${order_id}`, req.ip);
    res.status(403).json({ error: 'Signature webhook tidak valid.' });
    return;
  }

  if (Number(gross_amount) !== payment.amount) {
    res.status(400).json({ error: 'Nominal gross_amount tidak cocok dengan tagihan.' });
    return;
  }

  const isSuccess = transaction_status === 'settlement' || transaction_status === 'capture';
  if (!isSuccess) {
    db.prepare("UPDATE payments SET status = 'rejected' WHERE id = ?").run(payment.id);
    res.json({ ok: true, status: 'rejected' });
    return;
  }

  db.transaction(() => {
    if (payment.status === 'verified') return;

    db.prepare("UPDATE payments SET status = 'verified', verified_at = datetime('now') WHERE id = ?").run(payment.id);
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(payment.booking_id) as {
      id: number;
      customer_id: number;
      talent_id: number;
      total_amount: number;
      paid_amount: number;
      booking_code: string;
      status: string;
    };

    const newPaid = Math.min(booking.total_amount, booking.paid_amount + payment.amount);
    const fullyPaid = newPaid >= booking.total_amount;
    const newPaymentStatus = fullyPaid ? 'paid' : 'dp_paid';
    const newBookingStatus = booking.status === 'pending_payment' || booking.status === 'pending_verification' ? 'awaiting_talent' : booking.status;

    db.prepare('UPDATE bookings SET paid_amount = ?, payment_status = ?, status = ? WHERE id = ?').run(
      newPaid,
      newPaymentStatus,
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
      'Pembayaran Terverifikasi',
      `Pembayaran untuk pesanan ${booking.booking_code} telah terverifikasi via Midtrans webhook.`
    );
  })();

  logAudit(null, 'MIDTRANS_WEBHOOK_VERIFIED', 'payments', payment.id, `Verified ${order_id}`, req.ip);
  res.json({ ok: true, booking: hydrateBooking(payment.booking_id) });
});

// Manual Bank Transfer Proof Upload
bookingRouter.post('/bookings/:id/payments/proof', requireAuth, safeUpload.single('proof'), (req: AuthedRequest, res) => {
  const bookingId = Number(req.params.id);
  const access = assertBookingAccess(bookingId, req);
  if (!access.ok) {
    res.status(access.code).json({ error: access.msg });
    return;
  }

  const { orderId, senderName } = req.body as { orderId?: string; senderName?: string };
  if (!req.file) {
    res.status(400).json({ error: 'File bukti transfer wajib diunggah (JPG, PNG, atau PDF).' });
    return;
  }

  const proofUrl = `/uploads/${req.file.filename}`;
  const booking = access.booking as { id: number; booking_code: string; total_amount: number; dp_amount: number; paid_amount: number; payment_plan: 'dp' | 'full' };

  db.transaction(() => {
    let targetPayment = orderId
      ? (db.prepare('SELECT id FROM payments WHERE order_id = ? AND booking_id = ?').get(orderId, bookingId) as { id: number } | undefined)
      : undefined;

    if (!targetPayment) {
      const amount = booking.paid_amount === 0 && booking.payment_plan === 'dp'
        ? booking.dp_amount
        : Math.max(0, booking.total_amount - booking.paid_amount);
      const genOrderId = `TRF-${booking.booking_code}-${Date.now().toString().slice(-5)}`;
      const ins = db.prepare(`
        INSERT INTO payments (booking_id, order_id, method, payment_plan, amount, status, proof_url, bank_sender_name)
        VALUES (?, ?, 'bank_transfer', ?, ?, 'awaiting_verification', ?, ?)
      `).run(bookingId, genOrderId, booking.paid_amount === 0 ? booking.payment_plan : 'full', amount, proofUrl, senderName?.trim() || 'Transfer Bank');
      targetPayment = { id: Number(ins.lastInsertRowid) };
    } else {
      db.prepare("UPDATE payments SET status = 'awaiting_verification', proof_url = ?, bank_sender_name = ? WHERE id = ?").run(
        proofUrl,
        senderName?.trim() || 'Transfer Bank',
        targetPayment.id
      );
    }

    db.prepare("UPDATE bookings SET payment_status = 'pending_verification', status = CASE WHEN status = 'pending_payment' THEN 'pending_verification' ELSE status END WHERE id = ?").run(bookingId);
  })();

  logAudit(req.user!.userId, 'PAYMENT_PROOF_UPLOADED', 'bookings', bookingId, `Uploaded transfer proof ${proofUrl}`, req.ip);
  res.json({ booking: hydrateBooking(bookingId) });
});

// Refund request according to policy
bookingRouter.post('/bookings/:id/refund', requireAuth, (req: AuthedRequest, res) => {
  const bookingId = Number(req.params.id);
  const access = assertBookingAccess(bookingId, req);
  if (!access.ok) {
    res.status(access.code).json({ error: access.msg });
    return;
  }

  const booking = access.booking as {
    id: number;
    booking_code: string;
    paid_amount: number;
    event_date: string;
    status: string;
    talent_id: number;
  };

  if (booking.status === 'completed' || booking.status === 'refunded' || booking.status === 'cancelled') {
    res.status(400).json({ error: 'Pesanan ini tidak memenuhi syarat pembatalan/refund.' });
    return;
  }

  const policy = calculateRefundPolicyAmount(booking.paid_amount, booking.event_date);

  db.transaction(() => {
    const newStatus = policy.refundAmount > 0 ? 'refunded' : 'cancelled';
    const newPayStatus = policy.refundAmount > 0 ? 'refunded' : (booking.paid_amount > 0 ? 'dp_paid' : 'unpaid');
    db.prepare('UPDATE bookings SET status = ?, payment_status = ? WHERE id = ?').run(newStatus, newPayStatus, bookingId);
    if (policy.refundAmount > 0) {
      db.prepare("UPDATE invoices SET status = 'refunded' WHERE booking_id = ?").run(bookingId);
      db.prepare("UPDATE payments SET status = 'refunded' WHERE booking_id = ? AND status = 'verified'").run(bookingId);
    }
    db.prepare("UPDATE commissions SET status = 'reversed' WHERE booking_id = ?").run(bookingId);
    db.prepare("DELETE FROM availability WHERE talent_id = ? AND note = ?").run(booking.talent_id, `Booking ${booking.booking_code}`);
  })();

  logAudit(req.user!.userId, 'BOOKING_REFUND', 'bookings', bookingId, `${policy.policyLabel} (${policy.refundAmount})`, req.ip);
  res.json({
    policy,
    booking: hydrateBooking(bookingId),
  });
});

// Customer review
bookingRouter.post('/bookings/:id/review', requireAuth, (req: AuthedRequest, res) => {
  const bookingId = Number(req.params.id);
  const { rating, comment } = req.body as { rating?: number; comment?: string };
  const numRating = Math.round(Number(rating));
  if (!Number.isFinite(numRating) || numRating < 1 || numRating > 5 || !comment || comment.trim().length < 5) {
    res.status(400).json({ error: 'Rating (1-5) dan ulasan minimal 5 karakter wajib diisi.' });
    return;
  }

  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as {
    id: number;
    customer_id: number;
    talent_id: number;
    status: string;
  } | undefined;

  if (!booking) {
    res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    return;
  }
  if (booking.customer_id !== req.user!.userId) {
    res.status(403).json({ error: 'Hanya pemesan yang dapat memberikan ulasan.' });
    return;
  }
  if (booking.status !== 'completed') {
    res.status(400).json({ error: 'Ulasan hanya dapat dikirim setelah pekerjaan selesai.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM reviews WHERE booking_id = ?').get(bookingId);
  if (existing) {
    res.status(409).json({ error: 'Anda sudah memberikan ulasan untuk pesanan ini.' });
    return;
  }

  db.transaction(() => {
    db.prepare('INSERT INTO reviews (booking_id, talent_id, customer_id, rating, comment) VALUES (?, ?, ?, ?, ?)').run(
      bookingId,
      booking.talent_id,
      req.user!.userId,
      numRating,
      comment.trim()
    );
    const stats = db.prepare('SELECT AVG(rating) as avgRating, COUNT(*) as cnt FROM reviews WHERE talent_id = ?').get(booking.talent_id) as {
      avgRating: number;
      cnt: number;
    };
    db.prepare('UPDATE talent_profiles SET rating_avg = ?, review_count = ? WHERE id = ?').run(
      Number(stats.avgRating.toFixed(1)),
      stats.cnt,
      booking.talent_id
    );
  })();

  res.status(201).json({ booking: hydrateBooking(bookingId) });
});

// Messages & Admin Chat
bookingRouter.get('/messages', requireAuth, (req: AuthedRequest, res) => {
  const bookingId = req.query.bookingId ? Number(req.query.bookingId) : null;
  if (bookingId) {
    const access = assertBookingAccess(bookingId, req);
    if (!access.ok) {
      res.status(access.code).json({ error: access.msg });
      return;
    }
    const messages = db.prepare(`
      SELECT m.*, u.name as sender_name, r.name as sender_role
      FROM messages m
      JOIN users u ON u.id = m.sender_id
      JOIN roles r ON r.id = u.role_id
      WHERE m.booking_id = ?
      ORDER BY m.created_at ASC
    `).all(bookingId);
    res.json({ messages });
    return;
  }

  const user = req.user!;
  const messages = user.role === 'admin'
    ? db.prepare(`
        SELECT m.*, u.name as sender_name, r.name as sender_role
        FROM messages m
        JOIN users u ON u.id = m.sender_id
        JOIN roles r ON r.id = u.role_id
        ORDER BY m.created_at DESC LIMIT 60
      `).all()
    : db.prepare(`
        SELECT m.*, u.name as sender_name, r.name as sender_role
        FROM messages m
        JOIN users u ON u.id = m.sender_id
        JOIN roles r ON r.id = u.role_id
        WHERE m.sender_id = ? OR m.receiver_id = ?
        ORDER BY m.created_at ASC
      `).all(user.userId, user.userId);
  res.json({ messages });
});

bookingRouter.post('/messages', requireAuth, (req: AuthedRequest, res) => {
  const { bookingId, body } = req.body as { bookingId?: number | null; body?: string };
  if (!body || body.trim().length === 0) {
    res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
    return;
  }

  if (bookingId) {
    const access = assertBookingAccess(Number(bookingId), req);
    if (!access.ok) {
      res.status(access.code).json({ error: access.msg });
      return;
    }
  }

  const ins = db.prepare('INSERT INTO messages (booking_id, sender_id, receiver_id, body) VALUES (?, ?, NULL, ?)').run(
    bookingId || null,
    req.user!.userId,
    body.trim()
  );

  const message = db.prepare(`
    SELECT m.*, u.name as sender_name, r.name as sender_role
    FROM messages m
    JOIN users u ON u.id = m.sender_id
    JOIN roles r ON r.id = u.role_id
    WHERE m.id = ?
  `).get(Number(ins.lastInsertRowid));

  res.status(201).json({ message });
});

bookingRouter.get('/notifications', requireAuth, (req: AuthedRequest, res) => {
  const notifications = db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20').all(req.user!.userId);
  res.json({ notifications });
});

bookingRouter.put('/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user!.userId);
  res.json({ ok: true });
});
