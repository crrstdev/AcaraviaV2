import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

const dbPath = path.resolve(process.cwd(), process.env.SQLITE_DB_PATH || './data/acaravia.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new Database(dbPath);
db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');

export function getDbPath(): string {
  return dbPath;
}

export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      phone TEXT,
      avatar_url TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS service_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      starting_price INTEGER NOT NULL DEFAULT 500000,
      icon_name TEXT NOT NULL DEFAULT 'Camera',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS talent_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      specialty TEXT NOT NULL,
      category_id INTEGER NOT NULL,
      city TEXT NOT NULL,
      bio TEXT NOT NULL,
      experience_years INTEGER NOT NULL DEFAULT 1,
      hourly_rate INTEGER NOT NULL DEFAULT 350000,
      daily_rate INTEGER NOT NULL DEFAULT 2500000,
      rating_avg REAL NOT NULL DEFAULT 0,
      review_count INTEGER NOT NULL DEFAULT 0,
      is_verified INTEGER NOT NULL DEFAULT 0,
      verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
      bank_name TEXT,
      bank_account_number TEXT,
      bank_account_holder TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES service_categories(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      talent_id INTEGER NOT NULL,
      category_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      base_price INTEGER NOT NULL,
      unit TEXT NOT NULL DEFAULT 'jam',
      is_active INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (talent_id) REFERENCES talent_profiles(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES service_categories(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS packages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      talent_id INTEGER NOT NULL,
      service_id INTEGER,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      duration_hours INTEGER NOT NULL,
      price INTEGER NOT NULL,
      deliverables TEXT NOT NULL,
      is_popular INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (talent_id) REFERENCES talent_profiles(id) ON DELETE CASCADE,
      FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS portfolios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      talent_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      media_type TEXT NOT NULL CHECK (media_type IN ('image', 'video')),
      media_url TEXT NOT NULL,
      category_name TEXT NOT NULL,
      client_name TEXT,
      year INTEGER NOT NULL DEFAULT 2026,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (talent_id) REFERENCES talent_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS equipment (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      brand TEXT NOT NULL,
      specs TEXT NOT NULL,
      daily_rate INTEGER NOT NULL,
      stock_qty INTEGER NOT NULL DEFAULT 1,
      image_url TEXT,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS promo_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'fixed')),
      discount_value INTEGER NOT NULL,
      max_discount INTEGER,
      min_order INTEGER NOT NULL DEFAULT 0,
      usage_limit INTEGER NOT NULL DEFAULT 100,
      used_count INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      expires_at TEXT
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_code TEXT NOT NULL UNIQUE,
      customer_id INTEGER NOT NULL,
      talent_id INTEGER NOT NULL,
      category_id INTEGER NOT NULL,
      package_id INTEGER,
      job_location TEXT NOT NULL,
      event_date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      duration_hours INTEGER NOT NULL,
      notes TEXT,
      payment_plan TEXT NOT NULL CHECK (payment_plan IN ('dp', 'full')),
      subtotal INTEGER NOT NULL,
      discount_amount INTEGER NOT NULL DEFAULT 0,
      platform_fee INTEGER NOT NULL DEFAULT 0,
      total_amount INTEGER NOT NULL,
      dp_amount INTEGER NOT NULL,
      paid_amount INTEGER NOT NULL DEFAULT 0,
      commission_rate REAL NOT NULL DEFAULT 0.12,
      commission_amount INTEGER NOT NULL DEFAULT 0,
      talent_net_amount INTEGER NOT NULL DEFAULT 0,
      promo_code TEXT,
      status TEXT NOT NULL DEFAULT 'pending_payment' CHECK (status IN (
        'pending_payment', 'pending_verification', 'awaiting_talent',
        'confirmed', 'in_progress', 'completed', 'cancelled', 'refunded'
      )),
      payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN (
        'unpaid', 'dp_paid', 'paid', 'pending_verification', 'refunded', 'failed'
      )),
      deliverable_url TEXT,
      deliverable_notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE RESTRICT,
      FOREIGN KEY (talent_id) REFERENCES talent_profiles(id) ON DELETE RESTRICT,
      FOREIGN KEY (category_id) REFERENCES service_categories(id) ON DELETE RESTRICT,
      FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS booking_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL,
      item_type TEXT NOT NULL CHECK (item_type IN ('package', 'equipment', 'service')),
      reference_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price INTEGER NOT NULL,
      subtotal INTEGER NOT NULL,
      FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS availability (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      talent_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'booked', 'blocked')),
      note TEXT,
      FOREIGN KEY (talent_id) REFERENCES talent_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL,
      order_id TEXT NOT NULL UNIQUE,
      method TEXT NOT NULL CHECK (method IN ('midtrans', 'bank_transfer')),
      payment_plan TEXT NOT NULL CHECK (payment_plan IN ('dp', 'full')),
      amount INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'awaiting_verification', 'verified', 'rejected', 'refunded')),
      proof_url TEXT,
      bank_sender_name TEXT,
      gateway_signature TEXT,
      verified_by INTEGER,
      verified_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
      FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL UNIQUE,
      invoice_number TEXT NOT NULL UNIQUE,
      issued_at TEXT NOT NULL DEFAULT (datetime('now')),
      due_date TEXT NOT NULL,
      subtotal INTEGER NOT NULL,
      discount_amount INTEGER NOT NULL DEFAULT 0,
      platform_fee INTEGER NOT NULL DEFAULT 0,
      total_amount INTEGER NOT NULL,
      paid_amount INTEGER NOT NULL DEFAULT 0,
      balance_due INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'partial', 'paid', 'refunded')),
      FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL UNIQUE,
      talent_id INTEGER NOT NULL,
      customer_id INTEGER NOT NULL,
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      comment TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
      FOREIGN KEY (talent_id) REFERENCES talent_profiles(id) ON DELETE CASCADE,
      FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS commissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL UNIQUE,
      talent_id INTEGER NOT NULL,
      gross_amount INTEGER NOT NULL,
      commission_rate REAL NOT NULL,
      commission_amount INTEGER NOT NULL,
      talent_net_amount INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'settled', 'reversed')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
      FOREIGN KEY (talent_id) REFERENCES talent_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS payouts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      talent_id INTEGER NOT NULL,
      amount INTEGER NOT NULL,
      bank_name TEXT NOT NULL,
      bank_account_number TEXT NOT NULL,
      bank_account_holder TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'processing', 'paid', 'rejected')),
      reference_note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      paid_at TEXT,
      FOREIGN KEY (talent_id) REFERENCES talent_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER,
      sender_id INTEGER NOT NULL,
      receiver_id INTEGER,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action TEXT NOT NULL,
      target_table TEXT NOT NULL,
      target_id TEXT,
      details TEXT,
      ip_address TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_talent_city ON talent_profiles(city);
    CREATE INDEX IF NOT EXISTS idx_talent_category ON talent_profiles(category_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_talent_date ON bookings(talent_id, event_date);
    CREATE INDEX IF NOT EXISTS idx_bookings_customer ON bookings(customer_id);
    CREATE INDEX IF NOT EXISTS idx_availability_talent_date ON availability(talent_id, date);
    CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments(booking_id);
    CREATE INDEX IF NOT EXISTS idx_messages_booking ON messages(booking_id);
  `);
}

export function seedDatabase(): void {
  const roleCount = db.prepare('SELECT COUNT(*) as cnt FROM roles').get() as { cnt: number };
  if (roleCount.cnt > 0) {
    return;
  }

  const runSeed = db.transaction(() => {
    const insertRole = db.prepare('INSERT INTO roles (name, description) VALUES (?, ?)');
    const customerRoleId = Number(insertRole.run('customer', 'Klien pemesan jasa produksi & sewa alat').lastInsertRowid);
    const talentRoleId = Number(insertRole.run('talent', 'Kreator, kru produksi, dan penyedia jasa').lastInsertRowid);
    insertRole.run('admin', 'Administrator operasional platform ACARAVIA.COM');

    // Settings
    const insertSetting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
    insertSetting.run('platform_name', 'ACARAVIA.COM');
    insertSetting.run('tagline', 'Capture Every Moment. Create Every Story.');
    insertSetting.run('platform_fee_rate', '0.05');
    insertSetting.run('commission_rate', '0.12');
    insertSetting.run('default_dp_percent', '30');
    insertSetting.run('bank_name', 'BCA (Bank Central Asia)');
    insertSetting.run('bank_account_number', '5420-8891-20');
    insertSetting.run('bank_account_holder', 'PT Acaravia Kreasi Nusantara');

    // 12 Categories
    const categories = [
      { slug: 'kameramen-videografer', name: 'Kameramen & Videografer', description: 'Operator kamera sinema & produksi video multi-kamera.', starting_price: 450000, icon: 'Video' },
      { slug: 'drone-pilot', name: 'Drone Pilot', description: 'Penerbang drone sinematografi udara & FPV bersertifikat.', starting_price: 750000, icon: 'Plane' },
      { slug: 'fotografer', name: 'Fotografer', description: 'Fotografi editorial, korporat, produk, dan potret studio.', starting_price: 400000, icon: 'Camera' },
      { slug: 'video-editor', name: 'Video Editor', description: 'Offline/online editing, color grading DaVinci, dan motion graphics.', starting_price: 350000, icon: 'Scissors' },
      { slug: 'wedding-documentation', name: 'Wedding Documentation', description: 'Tim dokumentasi akad, resepsi, dan same-day edit cinematic.', starting_price: 3500000, icon: 'Heart' },
      { slug: 'prewedding', name: 'Prewedding', description: 'Sesi foto & film prewedding tematik indoor maupun destinasi.', starting_price: 2500000, icon: 'Sparkles' },
      { slug: 'event-documentation', name: 'Event Documentation', description: 'Konferensi, konser, pameran, dan festival skala nasional.', starting_price: 1800000, icon: 'Calendar' },
      { slug: 'commercial-production', name: 'Commercial Production', description: 'TVC, brand film, dan kampanye digital berstandar agensi.', starting_price: 5500000, icon: 'Film' },
      { slug: 'live-streaming', name: 'Live Streaming', description: 'Multi-cam switcher, encoder redundan, dan broadcast webinar.', starting_price: 2800000, icon: 'Radio' },
      { slug: 'lighting-audio-operator', name: 'Lighting & Audio Operator', description: 'Gaffer, penata cahaya studio, dan sound recordist lapangan.', starting_price: 500000, icon: 'Mic' },
      { slug: 'camera-assistant', name: 'Camera Assistant', description: '1st AC focus puller, DIT data wrangler, dan gimbal tech.', starting_price: 400000, icon: 'Aperture' },
      { slug: 'rental-peralatan', name: 'Rental Kamera, Lensa, Drone, Lighting & Audio', description: 'Sewa unit kamera sinema, lensa prime, drone, lampu, dan mic.', starting_price: 300000, icon: 'Package' },
    ];

    const insertCat = db.prepare(
      'INSERT INTO service_categories (slug, name, description, starting_price, icon_name, sort_order) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const catIds: Record<string, number> = {};
    categories.forEach((cat, idx) => {
      catIds[cat.slug] = Number(insertCat.run(cat.slug, cat.name, cat.description, cat.starting_price, cat.icon, idx + 1).lastInsertRowid);
    });

    // Demo Customer & Talent Users (bcrypt hashed)
    const demoCustomerHash = bcrypt.hashSync('DemoCustomer123!', 10);
    const demoTalentHash = bcrypt.hashSync('DemoTalent123!', 10);

    const insertUser = db.prepare(
      'INSERT INTO users (role_id, name, email, password_hash, phone, avatar_url) VALUES (?, ?, ?, ?, ?, ?)'
    );

    const customer1Id = Number(insertUser.run(
      customerRoleId,
      'Rina Kusuma',
      'rina@acara.id',
      demoCustomerHash,
      '0812-8800-1122',
      null
    ).lastInsertRowid);

    const customer2Id = Number(insertUser.run(
      customerRoleId,
      'Dimas Wijaya',
      'dimas@brandlab.co.id',
      demoCustomerHash,
      '0811-7700-3344',
      null
    ).lastInsertRowid);

    const talentUsers = [
      {
        name: 'Rafi Pratama',
        email: 'rafi@acaravia.com',
        phone: '0812-9001-4401',
        avatar: '/src/assets/images/talent_director_dp_1797435544409.jpg',
        displayName: 'Rafi Pratama — Director of Photography',
        specialty: 'Commercial Film & Anamorphic Cinematography',
        categorySlug: 'commercial-production',
        city: 'Jakarta',
        bio: 'Sinematografer berpengalaman 11 tahun menangani iklan televisi, brand documentary, dan film pendek untuk agensi kreatif Asia Tenggara. Menguasai sistem kamera ARRI Alexa Mini LF, RED V-Raptor, dan Sony FX6.',
        years: 11,
        hourly: 650000,
        daily: 5500000,
        rating: 4.9,
        reviews: 3,
        verified: 1,
        verStatus: 'verified',
        bank: 'BCA',
        accNum: '4420192831',
        accHolder: 'Rafi Pratama',
      },
      {
        name: 'Clara Santoso',
        email: 'clara@acaravia.com',
        phone: '0813-4500-2219',
        avatar: '/src/assets/images/talent_drone_pilot_1797435543364.jpg',
        displayName: 'Clara Santoso — Certified Aerial & FPV Pilot',
        specialty: 'Cinema Heavy-Lift Drone & Indoor FPV',
        categorySlug: 'drone-pilot',
        city: 'Bali',
        bio: 'Pilot drone berlisensi APDI & CASR Part 107 dengan spesialisasi pengambilan gambar udara resor, properti arsitektur, dan kejar-kejaran otomotif menggunakan DJI Inspire 3 serta CineLifters FPV.',
        years: 7,
        hourly: 800000,
        daily: 6200000,
        rating: 4.9,
        reviews: 2,
        verified: 1,
        verStatus: 'verified',
        bank: 'Mandiri',
        accNum: '132009981234',
        accHolder: 'Clara Santoso',
      },
      {
        name: 'Nadia Larasati',
        email: 'nadia@acaravia.com',
        phone: '0815-8820-9011',
        avatar: '/src/assets/images/talent_photographer_1797435544837.jpg',
        displayName: 'Nadia Larasati — Editorial & Wedding Photographer',
        specialty: 'Fine-Art Wedding, Prewedding & Medium Format Portrait',
        categorySlug: 'wedding-documentation',
        city: 'Bandung',
        bio: 'Fotografer dokumenter dan editorial fashion yang menggabungkan pendekatan pencahayaan alami dan format medium Hasselblad untuk mengabadikan pernikahan intim serta kampanye mode.',
        years: 8,
        hourly: 500000,
        daily: 4200000,
        rating: 4.8,
        reviews: 2,
        verified: 1,
        verStatus: 'verified',
        bank: 'BCA',
        accNum: '7770123988',
        accHolder: 'Nadia Larasati',
      },
      {
        name: 'Bagas Prakoso',
        email: 'bagas@acaravia.com',
        phone: '0812-3300-7712',
        avatar: '/src/assets/images/portfolio_commercial_shoot_1797435545254.jpg',
        displayName: 'Bagas Prakoso — Live Broadcast & Multi-Cam Lead',
        specialty: 'Multi-Cam Live Streaming & Corporate Summit',
        categorySlug: 'live-streaming',
        city: 'Jakarta',
        bio: 'Produser teknis live streaming untuk konferensi korporat, peluncuran produk hybrid, dan konser musik dengan sistem ATEM Constellation 4K dan koneksi bonding redundan.',
        years: 9,
        hourly: 550000,
        daily: 4800000,
        rating: 4.8,
        reviews: 1,
        verified: 1,
        verStatus: 'verified',
        bank: 'BNI',
        accNum: '0991234510',
        accHolder: 'Bagas Prakoso',
      },
      {
        name: 'Reza Mahendra',
        email: 'reza@acaravia.com',
        phone: '0818-4490-1200',
        avatar: '/src/assets/images/equipment_cinema_kit_1797435545760.jpg',
        displayName: 'Reza Mahendra — Senior Video Editor & Colorist',
        specialty: 'DaVinci Resolve Color Grading & Commercial Cut',
        categorySlug: 'video-editor',
        city: 'Surabaya',
        bio: 'Editor dan colorist bersertifikat untuk proyek iklan komersial, aftermovie festival, dan dokumenter. Menyediakan workflow remote review frame-accurate dan mastering Dolby/Rec.709.',
        years: 6,
        hourly: 380000,
        daily: 2900000,
        rating: 4.7,
        reviews: 1,
        verified: 1,
        verStatus: 'verified',
        bank: 'BCA',
        accNum: '2200887711',
        accHolder: 'Reza Mahendra',
      },
      {
        name: 'Tania Permata',
        email: 'tania@acaravia.com',
        phone: '0819-2211-8890',
        avatar: null,
        displayName: 'Tania Permata — Gaffer & Sound Recordist',
        specialty: 'Studio Lighting Design & Location Audio',
        categorySlug: 'lighting-audio-operator',
        city: 'Yogyakarta',
        bio: 'Penata cahaya dan perekam audio lokasi untuk produksi film independen, wawancara dokumenter, dan podcast video multi-track.',
        years: 5,
        hourly: 420000,
        daily: 3100000,
        rating: 4.6,
        reviews: 0,
        verified: 0,
        verStatus: 'pending',
        bank: 'Mandiri',
        accNum: '137001122334',
        accHolder: 'Tania Permata',
      },
    ];

    const insertTalent = db.prepare(`
      INSERT INTO talent_profiles (
        user_id, display_name, specialty, category_id, city, bio, experience_years,
        hourly_rate, daily_rate, rating_avg, review_count, is_verified, verification_status,
        bank_name, bank_account_number, bank_account_holder
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertService = db.prepare(
      'INSERT INTO services (talent_id, category_id, title, description, base_price, unit) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const insertPackage = db.prepare(
      'INSERT INTO packages (talent_id, service_id, name, description, duration_hours, price, deliverables, is_popular) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    const insertPortfolio = db.prepare(
      'INSERT INTO portfolios (talent_id, title, media_type, media_url, category_name, client_name, year) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    const insertAvailability = db.prepare(
      'INSERT INTO availability (talent_id, date, start_time, end_time, status, note) VALUES (?, ?, ?, ?, ?, ?)'
    );

    const talentIds: number[] = [];

    talentUsers.forEach((t, idx) => {
      const uid = Number(insertUser.run(talentRoleId, t.name, t.email, demoTalentHash, t.phone, t.avatar).lastInsertRowid);
      const catId = catIds[t.categorySlug];
      const tid = Number(insertTalent.run(
        uid, t.displayName, t.specialty, catId, t.city, t.bio, t.years,
        t.hourly, t.daily, t.rating, t.reviews, t.verified, t.verStatus,
        t.bank, t.accNum, t.accHolder
      ).lastInsertRowid);
      talentIds.push(tid);

      const sid = Number(insertService.run(
        tid, catId, `${t.specialty} (Per Jam)`, `Jasa profesional ${t.specialty} di area ${t.city} dan sekitarnya.`, t.hourly, 'jam'
      ).lastInsertRowid);

      insertPackage.run(
        tid, sid, 'Half-Day Production (4 Jam)',
        'Cocok untuk sesi profil eksekutif, konten kampanye pendek, atau liputan acara singkat.',
        4, Math.round(t.daily * 0.65), 'Master file 4K ProRes/RAW, 1x revisi seleksi, cloud transfer.', 0
      );
      insertPackage.run(
        tid, sid, 'Full-Day Principal Shoot (8 Jam)',
        'Produksi sehari penuh termasuk setup lighting/rig, briefing teknis, dan backup data ganda.',
        8, t.daily, 'Full raw footage + 1x highlight edit 60 detik + color grade Rec.709.', 1
      );
      insertPackage.run(
        tid, sid, 'Extended Commercial Package (12 Jam)',
        'Produksi skala penuh dengan pre-production call sheet dan dukungan asisten teknis.',
        12, Math.round(t.daily * 1.4), 'Full raw + master edit 4K + 3x cutdowns vertikal 9:16 + proyek file.', 0
      );

      // Portfolios
      const portfolioImg = idx % 2 === 0
        ? '/src/assets/images/portfolio_commercial_shoot_1797435545254.jpg'
        : '/src/assets/images/hero_cinema_production_1797435542470.jpg';
      insertPortfolio.run(tid, `Kampanye Visual ${t.city} 2026`, 'image', portfolioImg, t.specialty, 'Studio Nusantara', 2026);
      insertPortfolio.run(tid, `Showreel Produksi ${t.name}`, 'image', '/src/assets/images/equipment_cinema_kit_1797435545760.jpg', t.specialty, 'Acaravia Showcase', 2026);

      // Availability block sample for one future date
      insertAvailability.run(tid, '2026-12-28', '08:00', '18:00', 'blocked', 'Produksi komersial tertutup');
    });

    // Equipment catalog
    const insertEquip = db.prepare(
      'INSERT INTO equipment (name, category, brand, specs, daily_rate, stock_qty, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    const equip1Id = Number(insertEquip.run(
      'Sony FX6 Cinema Line Kit + 24-70mm GM II', 'Kamera Sinema', 'Sony',
      'Full-Frame 4K 120fps, Dual Base ISO, 2x CFexpress Type A 160GB, V-Mount Battery', 1450000, 4,
      '/src/assets/images/equipment_cinema_kit_1797435545760.jpg'
    ).lastInsertRowid);
    const equip2Id = Number(insertEquip.run(
      'DJI Inspire 3 ProRes RAW Bundle', 'Drone Sinema', 'DJI',
      'Full-Frame 8K Zenmuse X9-8K Air, Dual RC Plus, 6x TB51 Batteries', 2800000, 2,
      '/src/assets/images/talent_drone_pilot_1797435543364.jpg'
    ).lastInsertRowid);
    insertEquip.run(
      'Aputure 600d Pro + Light Dome III', 'Lighting Studio', 'Aputure',
      '600W Daylight COB LED, Bowens Mount, C-Stand + Sandbag', 550000, 6,
      '/src/assets/images/portfolio_commercial_shoot_1797435545254.jpg'
    );
    insertEquip.run(
      'Sennheiser MKH 416 + Sound Devices MixPre-6 II', 'Audio & Boom', 'Sennheiser',
      'Shotgun Condenser, Boompole Carbon, 2x Wireless Lav G4', 480000, 5,
      '/src/assets/images/hero_cinema_production_1797435542470.jpg'
    );
    insertEquip.run(
      'ATEM Mini Extreme ISO Live Switcher Kit', 'Live Streaming', 'Blackmagic Design',
      '8-Input HDMI Switcher, Multi-track ISO Recording, Hollyland Mars 4K Wireless', 950000, 3,
      '/src/assets/images/hero_cinema_production_1797435542470.jpg'
    );
    insertEquip.run(
      'DJI RS 4 Pro Gimbal + Tilta Ring Grip', 'Stabilizer & Rig', 'DJI',
      'Carbon Fiber Arms, LiDAR Range Finder, Dual Follow Focus Motor', 420000, 5,
      '/src/assets/images/equipment_cinema_kit_1797435545760.jpg'
    );

    // Promo codes
    const insertPromo = db.prepare(
      'INSERT INTO promo_codes (code, discount_type, discount_value, max_discount, min_order, usage_limit, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    insertPromo.run('ACARAVIA10', 'percent', 10, 750000, 1500000, 200, '2027-12-31');
    insertPromo.run('SHOOT500K', 'fixed', 500000, 500000, 4000000, 50, '2027-06-30');

    // Seed 2 realistic bookings so dashboards & reviews have grounded relational records
    const insertBooking = db.prepare(`
      INSERT INTO bookings (
        booking_code, customer_id, talent_id, category_id, package_id, job_location,
        event_date, start_time, duration_hours, notes, payment_plan, subtotal,
        discount_amount, platform_fee, total_amount, dp_amount, paid_amount,
        commission_rate, commission_amount, talent_net_amount, promo_code,
        status, payment_status, deliverable_url, deliverable_notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const b1Id = Number(insertBooking.run(
      'ACV-2026-1001', customer1Id, talentIds[0], catIds['commercial-production'], 2,
      'SCBD Lot 14 Studio, Jakarta Selatan', '2026-12-10', '09:00', 8,
      'Shooting iklan peluncuran produk kopi artisan.', 'full', 6950000, 0, 347500, 7297500,
      2189250, 7297500, 0.12, 834000, 6116000, null, 'completed', 'paid',
      'https://storage.acaravia.local/deliverables/ACV-2026-1001-master.zip',
      'Master 4K ProRes 422 HQ + 3 cutdown Reels siap tayang.'
    ).lastInsertRowid);

    const b2Id = Number(insertBooking.run(
      'ACV-2026-1002', customer1Id, talentIds[1], catIds['drone-pilot'], 5,
      'Uluwatu Cliff Pavilion, Bali', '2026-12-22', '15:00', 4,
      'Pengambilan video udara golden hour untuk resort villa.', 'dp', 4030000, 403000, 181350, 3808350,
      1142505, 1142505, 0.12, 435240, 3191760, 'ACARAVIA10', 'confirmed', 'dp_paid',
      null, null
    ).lastInsertRowid);

    const insertBookingItem = db.prepare(
      'INSERT INTO booking_items (booking_id, item_type, reference_id, title, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    insertBookingItem.run(b1Id, 'package', 2, 'Full-Day Principal Shoot (8 Jam)', 1, 5500000, 5500000);
    insertBookingItem.run(b1Id, 'equipment', equip1Id, 'Sony FX6 Cinema Line Kit + 24-70mm GM II', 1, 1450000, 1450000);
    insertBookingItem.run(b2Id, 'package', 5, 'Half-Day Production (4 Jam)', 1, 4030000, 4030000);

    // Availability booked mark for b2
    insertAvailability.run(talentIds[1], '2026-12-22', '15:00', '19:00', 'booked', 'Booking ACV-2026-1002');

    const insertInvoice = db.prepare(`
      INSERT INTO invoices (booking_id, invoice_number, due_date, subtotal, discount_amount, platform_fee, total_amount, paid_amount, balance_due, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertInvoice.run(b1Id, 'INV/ACV/2026/1001', '2026-12-09', 6950000, 0, 347500, 7297500, 7297500, 0, 'paid');
    insertInvoice.run(b2Id, 'INV/ACV/2026/1002', '2026-12-21', 4030000, 403000, 181350, 3808350, 1142505, 2665845, 'partial');

    const insertPayment = db.prepare(`
      INSERT INTO payments (booking_id, order_id, method, payment_plan, amount, status, verified_at)
      VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
    `);
    insertPayment.run(b1Id, 'ORD-ACV-1001-FULL', 'midtrans', 'full', 7297500, 'verified');
    insertPayment.run(b2Id, 'ORD-ACV-1002-DP', 'bank_transfer', 'dp', 1142505, 'verified');

    const insertCommission = db.prepare(`
      INSERT INTO commissions (booking_id, talent_id, gross_amount, commission_rate, commission_amount, talent_net_amount, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insertCommission.run(b1Id, talentIds[0], 6950000, 0.12, 834000, 6116000, 'settled');
    insertCommission.run(b2Id, talentIds[1], 3627000, 0.12, 435240, 3191760, 'pending');

    // Reviews
    const insertReview = db.prepare(
      'INSERT INTO reviews (booking_id, talent_id, customer_id, rating, comment) VALUES (?, ?, ?, ?, ?)'
    );
    insertReview.run(
      b1Id, talentIds[0], customer1Id, 5,
      'Eksekusi di set sangat presisi, framing sinematik dan manajemen waktu kru luar biasa rapi. Hasil grading langsung siap tayang.'
    );

    // Messages & Notifications
    const insertMsg = db.prepare(
      'INSERT INTO messages (booking_id, sender_id, receiver_id, body) VALUES (?, ?, ?, ?)'
    );
    insertMsg.run(b2Id, customer1Id, null, 'Halo tim ACARAVIA, untuk sesi drone Uluwatu tanggal 22 Desember apakah perlu izin lokasi khusus?');
    insertMsg.run(b2Id, customer2Id, customer1Id, 'Halo, jadwal Anda sudah tercatat. Tim kami memastikan kelengkapan perizinan terbang lokasi.');

    const insertNotif = db.prepare(
      'INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)'
    );
    insertNotif.run(customer1Id, 'DP Terverifikasi', 'Pembayaran DP untuk booking ACV-2026-1002 telah diverifikasi dan jadwal Anda terkunci.');
    insertNotif.run(customer1Id, 'Hasil Pekerjaan Siap', 'File master untuk ACV-2026-1001 telah diunggah dan siap diunduh.');

    // Audit log
    db.prepare(
      'INSERT INTO audit_logs (user_id, action, target_table, target_id, details) VALUES (?, ?, ?, ?, ?)'
    ).run(null, 'SYSTEM_SEED', 'database', 'init', 'Inisialisasi skema relasional 20 tabel & data demonstrasi ACARAVIA.COM');
  });

  runSeed();
}
