import { useEffect, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatIDR } from '../lib/bookingMath';
import type {
  AuthUser,
  AvailabilitySlot,
  BookingRecord,
  PortfolioItem,
  TalentPackage,
  TalentProfile,
} from '../types';
import { MediaImage } from './MediaImage';

interface TalentDashboardProps {
  user: AuthUser;
}

interface TalentDashboardData {
  talent: TalentProfile;
  packages: TalentPackage[];
  portfolios: PortfolioItem[];
  availability: AvailabilitySlot[];
  commissions: Array<{
    id: number;
    booking_code: string;
    event_date: string;
    gross_amount: number;
    commission_rate: number;
    commission_amount: number;
    talent_net_amount: number;
    status: string;
  }>;
  payouts: Array<{
    id: number;
    amount: number;
    bank_name: string;
    bank_account_number: string;
    status: string;
    created_at: string;
  }>;
  earnings: {
    settled_total: number;
    pending_total: number;
    total_commission: number;
    available_for_payout: number;
  };
}

export function TalentDashboard({ user }: TalentDashboardProps) {
  const [tab, setTab] = useState<'orders' | 'portfolio' | 'packages' | 'availability' | 'earnings' | 'profile'>('orders');
  const [data, setData] = useState<TalentDashboardData | null>(null);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Forms
  const [deliverableUrlMap, setDeliverableUrlMap] = useState<Record<number, string>>({});
  const [pfTitle, setPfTitle] = useState('');
  const [pfCategory, setPfCategory] = useState('Commercial Production');
  const [pfClient, setPfClient] = useState('');
  const [pfFile, setPfFile] = useState<File | null>(null);
  const [pfUrl, setPfUrl] = useState('');

  const [pkgName, setPkgName] = useState('');
  const [pkgHours, setPkgHours] = useState(4);
  const [pkgPrice, setPkgPrice] = useState(2500000);
  const [pkgDeliverables, setPkgDeliverables] = useState('');

  const [availDate, setAvailDate] = useState('2026-12-30');
  const [availStart, setAvailStart] = useState('08:00');
  const [availEnd, setAvailEnd] = useState('17:00');
  const [availNote, setAvailNote] = useState('');

  const [payoutAmount, setPayoutAmount] = useState('');

  // Profile fields
  const [displayName, setDisplayName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [city, setCity] = useState('');
  const [bio, setBio] = useState('');
  const [hourlyRate, setHourlyRate] = useState(0);
  const [dailyRate, setDailyRate] = useState(0);
  const [bankName, setBankName] = useState('');
  const [bankNumber, setBankNumber] = useState('');
  const [bankHolder, setBankHolder] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const [tRes, bRes] = await Promise.all([
        apiFetch<TalentDashboardData>('/api/talent/dashboard'),
        apiFetch<{ bookings: BookingRecord[] }>('/api/bookings'),
      ]);
      setData(tRes);
      setBookings(bRes.bookings);

      const t = tRes.talent;
      setDisplayName(t.display_name);
      setSpecialty(t.specialty);
      setCity(t.city);
      setBio(t.bio);
      setHourlyRate(t.hourly_rate);
      setDailyRate(t.daily_rate);
      setBankName(t.bank_name || '');
      setBankNumber(t.bank_account_number || '');
      setBankHolder(t.bank_account_holder || '');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal memuat dashboard talent.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleBookingDecision = async (bookingId: number, action: 'accept' | 'reject' | 'start' | 'complete') => {
    setFeedback(null);
    try {
      await apiFetch(`/api/talent/bookings/${bookingId}/decision`, {
        method: 'PUT',
        body: JSON.stringify({
          action,
          deliverableUrl: deliverableUrlMap[bookingId] || undefined,
        }),
      });
      setFeedback(`Status booking diperbarui (${action}).`);
      await loadDashboard();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal memproses keputusan booking.');
    }
  };

  const handleAddPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append('title', pfTitle);
      formData.append('categoryName', pfCategory);
      formData.append('clientName', pfClient);
      if (pfFile) {
        formData.append('media', pfFile);
        formData.append('mediaType', pfFile.type.startsWith('video') ? 'video' : 'image');
      } else {
        formData.append('mediaUrl', pfUrl);
        formData.append('mediaType', 'image');
      }
      await apiFetch('/api/talent/portfolios', {
        method: 'POST',
        body: formData,
      });
      setPfTitle('');
      setPfClient('');
      setPfFile(null);
      setPfUrl('');
      setFeedback('Portofolio berhasil ditambahkan.');
      await loadDashboard();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal mengunggah portofolio.');
    }
  };

  const handleDeletePortfolio = async (id: number) => {
    await apiFetch(`/api/talent/portfolios/${id}`, { method: 'DELETE' });
    await loadDashboard();
  };

  const handleAddPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/talent/packages', {
        method: 'POST',
        body: JSON.stringify({
          name: pkgName,
          durationHours: pkgHours,
          price: pkgPrice,
          deliverables: pkgDeliverables,
        }),
      });
      setPkgName('');
      setPkgDeliverables('');
      setFeedback('Paket layanan baru disimpan.');
      await loadDashboard();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal menambah paket.');
    }
  };

  const handleAddBlockedSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/talent/availability', {
        method: 'POST',
        body: JSON.stringify({
          date: availDate,
          startTime: availStart,
          endTime: availEnd,
          status: 'blocked',
          note: availNote || 'Jadwal pribadi / proyek eksternal',
        }),
      });
      setAvailNote('');
      setFeedback('Jadwal ketersediaan diperbarui.');
      await loadDashboard();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal menambah blok jadwal.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/talent/profile', {
        method: 'PUT',
        body: JSON.stringify({
          displayName,
          specialty,
          city,
          bio,
          hourlyRate,
          dailyRate,
          bankName,
          bankAccountNumber: bankNumber,
          bankAccountHolder: bankHolder,
        }),
      });
      setFeedback('Profil talent & rekening pencairan berhasil disimpan.');
      await loadDashboard();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal menyimpan profil.');
    }
  };

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/talent/payouts', {
        method: 'POST',
        body: JSON.stringify({ amount: Number(payoutAmount) }),
      });
      setPayoutAmount('');
      setFeedback('Permintaan pencairan dana telah diajukan ke Admin.');
      await loadDashboard();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal mengajukan pencairan.');
    }
  };

  if (loading || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 text-sm text-zinc-400">
        Memuat ruang kerja talent...
      </div>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <p className="text-xs text-blue-400 font-medium">
            Dashboard Talent · Status Verifikasi: {data.talent.verification_status.toUpperCase()}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            {data.talent.display_name || user.name}
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Kelola pesanan masuk, portofolio, paket tarif, kalender, dan pencairan komisi.
          </p>
        </div>
        <div className="text-left sm:text-right">
          <div className="text-xs text-zinc-400">Saldo Siap Cair</div>
          <div className="font-mono text-2xl font-bold text-white tabular-nums">
            {formatIDR(data.earnings.available_for_payout)}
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
          { id: 'orders', label: `Pesanan Masuk (${bookings.length})` },
          { id: 'portfolio', label: `Portofolio (${data.portfolios.length})` },
          { id: 'packages', label: `Tarif & Paket (${data.packages.length})` },
          { id: 'availability', label: 'Kalender Ketersediaan' },
          { id: 'earnings', label: 'Pendapatan & Komisi' },
          { id: 'profile', label: 'Profil & Rekening' },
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

      {/* TAB: ORDERS */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {bookings.length === 0 ? (
            <div className="p-8 rounded-xl border border-zinc-800 bg-zinc-900/40 text-center text-xs text-zinc-400">
              Belum ada pesanan masuk.
            </div>
          ) : (
            bookings.map((bk) => (
              <div key={bk.id} className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/50 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-zinc-400 font-mono tabular-nums">
                      {bk.booking_code} · {bk.event_date} {bk.start_time} ({bk.duration_hours} jam) · <span className="text-blue-400 uppercase">{bk.status}</span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-white mt-1">
                      Klien: {bk.customer_name}
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">Lokasi: {bk.job_location}</p>
                    {bk.notes && <p className="text-xs text-zinc-300 mt-2">Brief: {bk.notes}</p>}
                  </div>
                  <div className="md:text-right">
                    <div className="text-xs text-zinc-400">Pendapatan Bersih Talent</div>
                    <div className="font-mono text-lg font-bold text-white tabular-nums">
                      {formatIDR(bk.talent_net_amount)}
                    </div>
                    <div className="text-xs text-zinc-500 font-mono tabular-nums">
                      Potongan komisi {Math.round(bk.commission_rate * 100)}%
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-zinc-800">
                  {(bk.status === 'awaiting_talent' || bk.status === 'pending_verification' || bk.status === 'pending_payment') && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleBookingDecision(bk.id, 'accept')}
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md cursor-pointer"
                      >
                        Terima Booking
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBookingDecision(bk.id, 'reject')}
                        className="px-3.5 py-2 text-xs font-medium text-red-300 bg-red-950/40 border border-red-900 rounded-md cursor-pointer"
                      >
                        Tolak
                      </button>
                    </>
                  )}
                  {bk.status === 'confirmed' && (
                    <button
                      type="button"
                      onClick={() => handleBookingDecision(bk.id, 'start')}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-zinc-800 hover:bg-zinc-700 rounded-md cursor-pointer"
                    >
                      Mulai Produksi (In Progress)
                    </button>
                  )}
                  {(bk.status === 'confirmed' || bk.status === 'in_progress') && (
                    <div className="flex flex-wrap items-center gap-2 flex-1">
                      <input
                        type="url"
                        value={deliverableUrlMap[bk.id] || ''}
                        onChange={(e) => setDeliverableUrlMap((prev) => ({ ...prev, [bk.id]: e.target.value }))}
                        placeholder="Link cloud / drive hasil pekerjaan..."
                        className="flex-1 min-w-[220px] px-3 py-1.5 text-xs bg-zinc-950 border border-zinc-800 rounded text-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleBookingDecision(bk.id, 'complete')}
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-md cursor-pointer"
                      >
                        Selesaikan &amp; Kirim Hasil
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: PORTFOLIO */}
      {tab === 'portfolio' && (
        <div className="space-y-6">
          <form onSubmit={handleAddPortfolio} className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/40 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Judul Karya</label>
              <input
                type="text"
                required
                value={pfTitle}
                onChange={(e) => setPfTitle(e.target.value)}
                placeholder="Contoh: Brand Film 2026"
                className="w-full px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Klien</label>
              <input
                type="text"
                value={pfClient}
                onChange={(e) => setPfClient(e.target.value)}
                placeholder="Nama klien / brand"
                className="w-full px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Upload Foto/Video (atau URL)</label>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.mp4"
                onChange={(e) => setPfFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-zinc-300"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Tambah Portofolio</span>
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.portfolios.map((pf) => (
              <div key={pf.id} className="rounded-lg border border-zinc-800 bg-zinc-900/50 overflow-hidden">
                <div className="aspect-[4/3] bg-zinc-900">
                  <MediaImage src={pf.media_url} alt={pf.title} fallbackTitle={pf.title} className="w-full h-full object-cover" />
                </div>
                <div className="p-4 flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-white">{pf.title}</h4>
                    <p className="text-xs text-zinc-400">{pf.client_name || 'Produksi'} · {pf.year}</p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Hapus ${pf.title}`}
                    onClick={() => handleDeletePortfolio(pf.id)}
                    className="p-2 text-zinc-400 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: PACKAGES */}
      {tab === 'packages' && (
        <div className="space-y-6">
          <form onSubmit={handleAddPackage} className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Nama Paket</label>
              <input
                type="text"
                required
                value={pkgName}
                onChange={(e) => setPkgName(e.target.value)}
                placeholder="Contoh: Paket Wedding Full Day"
                className="w-full px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Durasi (Jam)</label>
              <input
                type="number"
                min={1}
                value={pkgHours}
                onChange={(e) => setPkgHours(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Harga (IDR)</label>
              <input
                type="number"
                min={100000}
                step={50000}
                value={pkgPrice}
                onChange={(e) => setPkgPrice(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Deliverables</label>
              <input
                type="text"
                value={pkgDeliverables}
                onChange={(e) => setPkgDeliverables(e.target.value)}
                placeholder="Raw + 1 video highlight"
                className="w-full px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md cursor-pointer"
            >
              Tambah Paket
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.packages.map((pkg) => (
              <div key={pkg.id} className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/50 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-mono text-zinc-400">{pkg.duration_hours} jam</div>
                  <h4 className="font-display text-base font-semibold text-white mt-1">{pkg.name}</h4>
                  <p className="text-xs text-zinc-400 mt-2">{pkg.deliverables}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-zinc-800 flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-white tabular-nums">{formatIDR(pkg.price)}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/talent/packages/${pkg.id}`, { method: 'DELETE' });
                      await loadDashboard();
                    }}
                    className="text-xs text-red-400 hover:underline cursor-pointer"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: AVAILABILITY */}
      {tab === 'availability' && (
        <div className="space-y-6">
          <form onSubmit={handleAddBlockedSlot} className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/40 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Tanggal</label>
              <input type="date" value={availDate} onChange={(e) => setAvailDate(e.target.value)} className="w-full px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Jam Mulai</label>
              <input type="time" value={availStart} onChange={(e) => setAvailStart(e.target.value)} className="w-full px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Jam Selesai</label>
              <input type="time" value={availEnd} onChange={(e) => setAvailEnd(e.target.value)} className="w-full px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Catatan</label>
              <input type="text" value={availNote} onChange={(e) => setAvailNote(e.target.value)} placeholder="Proyek luar" className="w-full px-3 py-2 text-xs bg-zinc-950 border border-zinc-800 rounded text-white" />
            </div>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md cursor-pointer">
              Blokir Tanggal
            </button>
          </form>

          <div className="border border-zinc-800 rounded-xl divide-y divide-zinc-800 bg-zinc-900/40">
            {data.availability.map((a) => (
              <div key={a.id} className="px-5 py-3.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono text-white tabular-nums">{a.date} · {a.start_time} - {a.end_time}</span>
                  <span className="text-zinc-400 ml-3">{a.status.toUpperCase()} · {a.note || '-'}</span>
                </div>
                {a.status !== 'booked' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/talent/availability/${a.id}`, { method: 'DELETE' });
                      await loadDashboard();
                    }}
                    className="text-red-400 hover:underline cursor-pointer"
                  >
                    Buka Slot
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: EARNINGS & PAYOUTS */}
      {tab === 'earnings' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/50">
              <div className="text-xs text-zinc-400">Pendapatan Selesai (Settled)</div>
              <div className="font-mono text-xl font-bold text-white tabular-nums mt-1">
                {formatIDR(data.earnings.settled_total)}
              </div>
            </div>
            <div className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/50">
              <div className="text-xs text-zinc-400">Menunggu Penyelesaian</div>
              <div className="font-mono text-xl font-bold text-zinc-300 tabular-nums mt-1">
                {formatIDR(data.earnings.pending_total)}
              </div>
            </div>
            <div className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/50">
              <div className="text-xs text-zinc-400">Total Komisi Platform</div>
              <div className="font-mono text-xl font-bold text-zinc-400 tabular-nums mt-1">
                {formatIDR(data.earnings.total_commission)}
              </div>
            </div>
          </div>

          <form onSubmit={handleRequestPayout} className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/40 flex flex-col sm:flex-row gap-3 items-end">
            <div className="flex-1">
              <label className="block text-xs text-zinc-400 mb-1">
                Ajukan Pencairan ke {data.talent.bank_name || 'Rekening Belum Diatur'} ({data.talent.bank_account_number || '-'})
              </label>
              <input
                type="number"
                required
                min={50000}
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value)}
                placeholder={`Maksimal ${data.earnings.available_for_payout}`}
                className="w-full px-3.5 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded text-white font-mono"
              />
            </div>
            <button type="submit" className="px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md cursor-pointer">
              Ajukan Pencairan Dana
            </button>
          </form>

          <div className="border border-zinc-800 rounded-xl overflow-hidden bg-zinc-900/40">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400 bg-zinc-900">
                  <th className="py-3 px-4 text-left">Booking</th>
                  <th className="py-3 px-4 text-right">Nilai Bruto</th>
                  <th className="py-3 px-4 text-right">Komisi Platform</th>
                  <th className="py-3 px-4 text-right">Bersih Talent</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {data.commissions.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-4 font-mono text-white">{c.booking_code}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300">{formatIDR(c.gross_amount)}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-400">{formatIDR(c.commission_amount)}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-white font-semibold">{formatIDR(c.talent_net_amount)}</td>
                    <td className="py-3 px-4 text-right uppercase text-zinc-300">{c.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: PROFILE & BANK */}
      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/40 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Nama Profesional</label>
            <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded text-white" />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Spesialisasi</label>
            <input type="text" value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded text-white" />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Kota Domisili</label>
            <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded text-white" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Tarif / Jam</label>
              <input type="number" value={hourlyRate} onChange={(e) => setHourlyRate(Number(e.target.value))} className="w-full px-3.5 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded text-white font-mono" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Tarif / Hari</label>
              <input type="number" value={dailyRate} onChange={(e) => setDailyRate(Number(e.target.value))} className="w-full px-3.5 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded text-white font-mono" />
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-zinc-400 mb-1">Deskripsi Pengalaman</label>
            <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded text-white" />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Bank Pencairan</label>
            <input type="text" value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="BCA / Mandiri / BNI" className="w-full px-3.5 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded text-white" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">No. Rekening</label>
              <input type="text" value={bankNumber} onChange={(e) => setBankNumber(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded text-white font-mono" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Atas Nama</label>
              <input type="text" value={bankHolder} onChange={(e) => setBankHolder(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded text-white" />
            </div>
          </div>
          <div className="md:col-span-2 pt-2">
            <button type="submit" className="px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md cursor-pointer">
              Simpan Profil &amp; Rekening
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
