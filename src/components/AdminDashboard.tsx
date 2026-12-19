import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { apiFetch, getAuthToken } from '../lib/api';
import { formatIDR } from '../lib/bookingMath';
import type { AuthUser, BookingRecord, EquipmentItem, PromoCode, ServiceCategory } from '../types';

interface AdminDashboardProps {
  user: AuthUser;
}

interface AdminOverview {
  stats: {
    total_revenue: number;
    total_commissions: number;
    total_bookings: number;
    pending_talents: number;
    pending_payments: number;
    pending_payouts: number;
  };
  customers: Array<{
    id: number;
    name: string;
    email: string;
    phone: string | null;
    booking_count: number;
    total_spent: number;
    created_at: string;
  }>;
  talents: Array<{
    id: number;
    display_name: string;
    email: string;
    city: string;
    category_name: string;
    hourly_rate: number;
    is_verified: number;
    verification_status: string;
  }>;
  payments: Array<{
    id: number;
    booking_code: string;
    customer_name: string;
    order_id: string;
    method: string;
    payment_plan: string;
    amount: number;
    status: string;
    proof_url: string | null;
    bank_sender_name: string | null;
  }>;
  payouts: Array<{
    id: number;
    talent_name: string;
    amount: number;
    bank_name: string;
    bank_account_number: string;
    bank_account_holder: string;
    status: string;
  }>;
  promos: PromoCode[];
  categories: ServiceCategory[];
  equipment: EquipmentItem[];
  auditLogs: Array<{
    id: number;
    actor_email: string | null;
    action: string;
    target_table: string;
    details: string;
    created_at: string;
  }>;
  settings: Record<string, string>;
  storage: { provider: string; bucket: string; endpoint: string };
}

export function AdminDashboard({ user }: AdminDashboardProps) {
  const [tab, setTab] = useState<'verifications' | 'bookings' | 'promos' | 'catalog' | 'settings'>('verifications');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Promo form
  const [promoCode, setPromoCode] = useState('');
  const [promoType, setPromoType] = useState<'percent' | 'fixed'>('percent');
  const [promoValue, setPromoValue] = useState(15);
  const [promoMin, setPromoMin] = useState(1000000);

  // Equipment form
  const [eqName, setEqName] = useState('');
  const [eqCat, setEqCat] = useState('Kamera Sinema');
  const [eqBrand, setEqBrand] = useState('');
  const [eqRate, setEqRate] = useState(850000);

  // Settings form
  const [feeRate, setFeeRate] = useState('0.05');
  const [commRate, setCommRate] = useState('0.12');
  const [dpPercent, setDpPercent] = useState('30');
  const [bankName, setBankName] = useState('');
  const [bankAcc, setBankAcc] = useState('');
  const [bankHolder, setBankHolder] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ov, bk] = await Promise.all([
        apiFetch<AdminOverview>('/api/admin/overview'),
        apiFetch<{ bookings: BookingRecord[] }>('/api/bookings'),
      ]);
      setOverview(ov);
      setBookings(bk.bookings);
      setFeeRate(ov.settings.platform_fee_rate || '0.05');
      setCommRate(ov.settings.commission_rate || '0.12');
      setDpPercent(ov.settings.default_dp_percent || '30');
      setBankName(ov.settings.bank_name || '');
      setBankAcc(ov.settings.bank_account_number || '');
      setBankHolder(ov.settings.bank_account_holder || '');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal memuat konsol admin.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleDownloadBackup = async () => {
    const token = getAuthToken();
    const res = await fetch('/api/admin/backup', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `acaravia-backup-${new Date().toISOString().slice(0, 10)}.db`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading || !overview) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 text-sm text-zinc-400">
        Memuat statistik &amp; operasional admin...
      </div>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <p className="text-xs text-blue-400 font-medium">Konsol Administrator · {user.email}</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Manajemen Platform ACARAVIA.COM
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Penyimpanan aktif: {overview.storage.provider} ({overview.storage.bucket})
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadBackup}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-md cursor-pointer self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Unduh Backup SQLite</span>
        </button>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/60">
          <div className="text-xs text-zinc-400">Total Pendapatan Masuk</div>
          <div className="font-mono text-xl font-bold text-white tabular-nums mt-1">
            {formatIDR(overview.stats.total_revenue)}
          </div>
        </div>
        <div className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/60">
          <div className="text-xs text-zinc-400">Komisi Platform</div>
          <div className="font-mono text-xl font-bold text-blue-400 tabular-nums mt-1">
            {formatIDR(overview.stats.total_commissions)}
          </div>
        </div>
        <div className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/60">
          <div className="text-xs text-zinc-400">Total Booking</div>
          <div className="font-mono text-xl font-bold text-white tabular-nums mt-1">
            {overview.stats.total_bookings}
          </div>
        </div>
        <div className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/60">
          <div className="text-xs text-zinc-400">Antrean Verifikasi</div>
          <div className="font-mono text-xl font-bold text-amber-400 tabular-nums mt-1">
            {overview.stats.pending_payments + overview.stats.pending_talents + overview.stats.pending_payouts}
          </div>
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-md bg-zinc-900 border border-zinc-700 text-xs text-zinc-200">
          {feedback}
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-zinc-900 rounded-lg border border-zinc-800 overflow-x-auto">
        {[
          { id: 'verifications', label: 'Verifikasi Pembayaran & Talent' },
          { id: 'bookings', label: `Jadwal & Booking (${bookings.length})` },
          { id: 'promos', label: 'Customer & Promo' },
          { id: 'catalog', label: 'Layanan & Sewa Alat' },
          { id: 'settings', label: 'Pengaturan & Audit Log' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id ? 'bg-zinc-950 text-white border border-zinc-700' : 'text-zinc-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: VERIFICATIONS */}
      {tab === 'verifications' && (
        <div className="space-y-6">
          <div className="border border-zinc-800 rounded-xl overflow-hidden bg-zinc-900/40">
            <div className="px-5 py-3.5 border-b border-zinc-800 font-display text-sm font-semibold text-white">
              Verifikasi Pembayaran &amp; Bukti Transfer
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 bg-zinc-900">
                    <th className="py-2.5 px-4 text-left">Booking / Order</th>
                    <th className="py-2.5 px-4 text-left">Customer</th>
                    <th className="py-2.5 px-4 text-left">Metode</th>
                    <th className="py-2.5 px-4 text-right">Nominal</th>
                    <th className="py-2.5 px-4 text-left">Status</th>
                    <th className="py-2.5 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {overview.payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 px-4 font-mono text-white">
                        {p.booking_code}
                        <div className="text-[11px] text-zinc-500">{p.order_id}</div>
                      </td>
                      <td className="py-3 px-4 text-zinc-300">{p.customer_name}</td>
                      <td className="py-3 px-4 text-zinc-400">
                        {p.method} ({p.payment_plan})
                        {p.proof_url && (
                          <div>
                            <a href={p.proof_url} target="_blank" rel="noreferrer" className="text-blue-400 underline">
                              Lihat Bukti Transfer
                            </a>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-white">{formatIDR(p.amount)}</td>
                      <td className="py-3 px-4 uppercase text-zinc-300">{p.status}</td>
                      <td className="py-3 px-4 text-right space-x-2">
                        {p.status === 'awaiting_verification' || p.status === 'pending' ? (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                await apiFetch(`/api/admin/payments/${p.id}/verify`, {
                                  method: 'PUT',
                                  body: JSON.stringify({ action: 'approve' }),
                                });
                                setFeedback(`Pembayaran ${p.order_id} disetujui.`);
                                await loadAll();
                              }}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded cursor-pointer"
                            >
                              Setujui
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await apiFetch(`/api/admin/payments/${p.id}/verify`, {
                                  method: 'PUT',
                                  body: JSON.stringify({ action: 'reject' }),
                                });
                                await loadAll();
                              }}
                              className="px-2.5 py-1 bg-red-900/60 hover:bg-red-800 text-red-200 rounded cursor-pointer"
                            >
                              Tolak
                            </button>
                          </>
                        ) : (
                          <span className="text-zinc-500">Selesai</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="border border-zinc-800 rounded-xl overflow-hidden bg-zinc-900/40">
            <div className="px-5 py-3.5 border-b border-zinc-800 font-display text-sm font-semibold text-white">
              Manajemen &amp; Verifikasi Talent
            </div>
            <div className="divide-y divide-zinc-800">
              {overview.talents.map((t) => (
                <div key={t.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-white">{t.display_name}</div>
                    <div className="text-zinc-400">
                      {t.category_name} · {t.city} · {formatIDR(t.hourly_rate)}/jam · Status: <span className="uppercase text-blue-400">{t.verification_status}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {t.verification_status !== 'verified' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/admin/talents/${t.id}/verify`, {
                            method: 'PUT',
                            body: JSON.stringify({ status: 'verified' }),
                          });
                          setFeedback(`${t.display_name} berhasil diverifikasi.`);
                          await loadAll();
                        }}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded cursor-pointer"
                      >
                        Verifikasi Talent
                      </button>
                    )}
                    {t.verification_status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/admin/talents/${t.id}/verify`, {
                            method: 'PUT',
                            body: JSON.stringify({ status: 'rejected' }),
                          });
                          await loadAll();
                        }}
                        className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded cursor-pointer"
                      >
                        Cabut Verifikasi
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {overview.payouts.length > 0 && (
            <div className="border border-zinc-800 rounded-xl overflow-hidden bg-zinc-900/40">
              <div className="px-5 py-3.5 border-b border-zinc-800 font-display text-sm font-semibold text-white">
                Permintaan Pencairan Talent (Payouts)
              </div>
              <div className="divide-y divide-zinc-800">
                {overview.payouts.map((py) => (
                  <div key={py.id} className="px-5 py-3.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-white">{py.talent_name} · {formatIDR(py.amount)}</div>
                      <div className="text-zinc-400 font-mono">{py.bank_name} {py.bank_account_number} a.n {py.bank_account_holder}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      {py.status === 'requested' ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/admin/payouts/${py.id}`, {
                              method: 'PUT',
                              body: JSON.stringify({ status: 'paid', referenceNote: 'Transfer selesai oleh Admin' }),
                            });
                            await loadAll();
                          }}
                          className="px-3 py-1.5 bg-emerald-600 text-white rounded cursor-pointer"
                        >
                          Tandai Sudah Transfer
                        </button>
                      ) : (
                        <span className="uppercase text-zinc-400">{py.status}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BOOKINGS */}
      {tab === 'bookings' && (
        <div className="border border-zinc-800 rounded-xl overflow-hidden bg-zinc-900/40">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400 bg-zinc-900">
                  <th className="py-3 px-4 text-left">Kode</th>
                  <th className="py-3 px-4 text-left">Jadwal</th>
                  <th className="py-3 px-4 text-left">Customer</th>
                  <th className="py-3 px-4 text-left">Talent</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Terbayar</th>
                  <th className="py-3 px-4 text-left">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3 px-4 font-mono text-white">{b.booking_code}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-zinc-300">{b.event_date} {b.start_time}</td>
                    <td className="py-3 px-4 text-zinc-300">{b.customer_name}</td>
                    <td className="py-3 px-4 text-zinc-300">{b.talent_name}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-white">{formatIDR(b.total_amount)}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-400">{formatIDR(b.paid_amount)}</td>
                    <td className="py-3 px-4 uppercase text-blue-400">{b.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: CUSTOMERS & PROMOS */}
      {tab === 'promos' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="border border-zinc-800 rounded-xl overflow-hidden bg-zinc-900/40">
            <div className="px-5 py-3.5 border-b border-zinc-800 font-display text-sm font-semibold text-white">
              Daftar Customer ({overview.customers.length})
            </div>
            <div className="divide-y divide-zinc-800">
              {overview.customers.map((c) => (
                <div key={c.id} className="px-5 py-3.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-white">{c.name}</div>
                    <div className="text-zinc-400">{c.email} · {c.phone || '-'}</div>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-white">{formatIDR(c.total_spent)}</div>
                    <div className="text-zinc-400">{c.booking_count} booking</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await apiFetch('/api/admin/promos', {
                    method: 'POST',
                    body: JSON.stringify({
                      code: promoCode,
                      discountType: promoType,
                      discountValue: promoValue,
                      minOrder: promoMin,
                    }),
                  });
                  setPromoCode('');
                  setFeedback('Kode promo baru berhasil dibuat.');
                  await loadAll();
                } catch (err) {
                  setFeedback(err instanceof Error ? err.message : 'Gagal membuat promo.');
                }
              }}
              className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/40 grid grid-cols-2 gap-3"
            >
              <div className="col-span-2 font-display text-sm font-semibold text-white">Buat Kode Promo</div>
              <input
                type="text"
                required
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="KODE (contoh: CREW20)"
                className="px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white uppercase"
              />
              <select
                value={promoType}
                onChange={(e) => setPromoType(e.target.value as 'percent' | 'fixed')}
                className="px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white"
              >
                <option value="percent">Persen (%)</option>
                <option value="fixed">Potongan Tetap (IDR)</option>
              </select>
              <input
                type="number"
                value={promoValue}
                onChange={(e) => setPromoValue(Number(e.target.value))}
                placeholder="Nilai diskon"
                className="px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white font-mono"
              />
              <input
                type="number"
                value={promoMin}
                onChange={(e) => setPromoMin(Number(e.target.value))}
                placeholder="Minimal order"
                className="px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white font-mono"
              />
              <button type="submit" className="col-span-2 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md cursor-pointer">
                Simpan Promo
              </button>
            </form>

            <div className="border border-zinc-800 rounded-xl divide-y divide-zinc-800 bg-zinc-900/40">
              {overview.promos.map((pr) => (
                <div key={pr.id} className="px-5 py-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-mono font-bold text-white">{pr.code}</span>
                    <span className="text-zinc-400 ml-2">
                      {pr.discount_type === 'percent' ? `${pr.discount_value}%` : formatIDR(pr.discount_value)} · Terpakai {pr.used_count}/{pr.usage_limit}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/admin/promos/${pr.id}/toggle`, { method: 'PUT' });
                      await loadAll();
                    }}
                    className={`px-2.5 py-1 rounded cursor-pointer ${pr.is_active ? 'bg-emerald-950 text-emerald-300' : 'bg-zinc-800 text-zinc-400'}`}
                  >
                    {pr.is_active ? 'Aktif' : 'Nonaktif'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CATALOG */}
      {tab === 'catalog' && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/api/admin/equipment', {
                method: 'POST',
                body: JSON.stringify({ name: eqName, category: eqCat, brand: eqBrand, dailyRate: eqRate, stockQty: 2 }),
              });
              setEqName('');
              setEqBrand('');
              setFeedback('Unit peralatan rental berhasil ditambahkan.');
              await loadAll();
            }}
            className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/40 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Nama Alat</label>
              <input type="text" required value={eqName} onChange={(e) => setEqName(e.target.value)} placeholder="RED Komodo 6K" className="w-full px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Kategori</label>
              <input type="text" value={eqCat} onChange={(e) => setEqCat(e.target.value)} className="w-full px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Brand</label>
              <input type="text" value={eqBrand} onChange={(e) => setEqBrand(e.target.value)} placeholder="RED / Sony / DJI" className="w-full px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Tarif / Hari (IDR)</label>
              <input type="number" value={eqRate} onChange={(e) => setEqRate(Number(e.target.value))} className="w-full px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white font-mono" />
            </div>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md cursor-pointer">
              Tambah Alat
            </button>
          </form>

          <div className="border border-zinc-800 rounded-xl divide-y divide-zinc-800 bg-zinc-900/40">
            {overview.equipment.map((eq) => (
              <div key={eq.id} className="px-5 py-3 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-white">{eq.name}</div>
                  <div className="text-zinc-400">{eq.category} · {eq.brand} · Stok {eq.stock_qty}</div>
                </div>
                <div className="font-mono text-white tabular-nums">{formatIDR(eq.daily_rate)} / hari</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: SETTINGS & AUDIT */}
      {tab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/api/admin/settings', {
                method: 'PUT',
                body: JSON.stringify({
                  platform_fee_rate: feeRate,
                  commission_rate: commRate,
                  default_dp_percent: dpPercent,
                  bank_name: bankName,
                  bank_account_number: bankAcc,
                  bank_account_holder: bankHolder,
                }),
              });
              setFeedback('Pengaturan platform & komisi berhasil disimpan.');
              await loadAll();
            }}
            className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/40 space-y-4"
          >
            <h3 className="font-display text-base font-semibold text-white">Pengaturan Biaya, Komisi &amp; Rekening</h3>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Biaya Platform</label>
                <input type="text" value={feeRate} onChange={(e) => setFeeRate(e.target.value)} className="w-full px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white font-mono" />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Komisi Talent</label>
                <input type="text" value={commRate} onChange={(e) => setCommRate(e.target.value)} className="w-full px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white font-mono" />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Persentase DP (%)</label>
                <input type="text" value={dpPercent} onChange={(e) => setDpPercent(e.target.value)} className="w-full px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white font-mono" />
              </div>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Bank Penerima Transfer Manual</label>
              <input type="text" value={bankName} onChange={(e) => setBankName(e.target.value)} className="w-full px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Nomor Rekening</label>
                <input type="text" value={bankAcc} onChange={(e) => setBankAcc(e.target.value)} className="w-full px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white font-mono" />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Atas Nama</label>
                <input type="text" value={bankHolder} onChange={(e) => setBankHolder(e.target.value)} className="w-full px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white" />
              </div>
            </div>
            <button type="submit" className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md cursor-pointer">
              Simpan Pengaturan
            </button>
          </form>

          <div className="border border-zinc-800 rounded-xl overflow-hidden bg-zinc-900/40">
            <div className="px-5 py-3.5 border-b border-zinc-800 font-display text-sm font-semibold text-white">
              Audit Log Keamanan &amp; Transaksi Terbaru
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-zinc-800">
              {overview.auditLogs.map((log) => (
                <div key={log.id} className="px-5 py-3 text-xs">
                  <div className="flex justify-between text-zinc-400 font-mono">
                    <span className="text-white font-semibold">{log.action}</span>
                    <span>{log.created_at}</span>
                  </div>
                  <div className="text-zinc-400 mt-0.5">{log.details}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
