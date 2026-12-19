import { useEffect, useState } from 'react';
import { Calendar, Download, FileText, MessageSquare, Send, Star } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatIDR } from '../lib/bookingMath';
import type {
  AuthUser,
  BookingRecord,
  MessageRecord,
  NotificationRecord,
} from '../types';

interface CustomerDashboardProps {
  user: AuthUser;
  refreshKey?: number;
  onOpenInvoice: (booking: BookingRecord) => void;
  onUserUpdated: (user: AuthUser) => void;
  onStartBooking: () => void;
}

export function CustomerDashboard({
  user,
  refreshKey = 0,
  onOpenInvoice,
  onUserUpdated,
  onStartBooking,
}: CustomerDashboardProps) {
  const [tab, setTab] = useState<'bookings' | 'calendar' | 'chat' | 'profile'>('bookings');
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Review state
  const [reviewBookingId, setReviewBookingId] = useState<number | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewFeedback, setReviewFeedback] = useState<string | null>(null);

  // Chat state
  const [chatText, setChatText] = useState('');
  const [chatBookingId, setChatBookingId] = useState<string>('');

  // Profile state
  const [profileName, setProfileName] = useState(user.name);
  const [profilePhone, setProfilePhone] = useState(user.phone || '');
  const [profileSaved, setProfileSaved] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [bRes, mRes, nRes] = await Promise.all([
        apiFetch<{ bookings: BookingRecord[] }>('/api/bookings'),
        apiFetch<{ messages: MessageRecord[] }>('/api/messages'),
        apiFetch<{ notifications: NotificationRecord[] }>('/api/notifications'),
      ]);
      setBookings(bRes.bookings);
      setMessages(mRes.messages);
      setNotifications(nRes.notifications);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [refreshKey]);

  const handleSubmitReview = async (e: React.FormEvent, bookingId: number) => {
    e.preventDefault();
    setReviewFeedback(null);
    try {
      await apiFetch(`/api/bookings/${bookingId}/review`, {
        method: 'POST',
        body: JSON.stringify({ rating: reviewRating, comment: reviewComment }),
      });
      setReviewBookingId(null);
      setReviewComment('');
      setReviewFeedback('Ulasan Anda berhasil disimpan.');
      await loadData();
    } catch (err) {
      setReviewFeedback(err instanceof Error ? err.message : 'Gagal mengirim ulasan.');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    try {
      const res = await apiFetch<{ message: MessageRecord }>('/api/messages', {
        method: 'POST',
        body: JSON.stringify({
          bookingId: chatBookingId ? Number(chatBookingId) : null,
          body: chatText.trim(),
        }),
      });
      setMessages((prev) => [...prev, res.message]);
      setChatText('');
    } catch {
      // ignore transient error
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaved(null);
    try {
      const res = await apiFetch<{ user: AuthUser }>('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ name: profileName, phone: profilePhone }),
      });
      onUserUpdated(res.user);
      setProfileSaved('Profil berhasil diperbarui.');
    } catch (err) {
      setProfileSaved(err instanceof Error ? err.message : 'Gagal memperbarui profil.');
    }
  };

  const handleMarkNotificationsRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'PUT' });
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <p className="text-xs text-blue-400 font-medium">Dashboard Customer</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Halo, {user.name}
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Kelola riwayat booking, invoice, jadwal produksi, dan hasil pekerjaan Anda.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartBooking}
          className="px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          Buat Booking Baru
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-zinc-900 rounded-lg border border-zinc-800 overflow-x-auto">
        {[
          { id: 'bookings', label: `Riwayat Booking (${bookings.length})` },
          { id: 'calendar', label: 'Kalender Pesanan' },
          { id: 'chat', label: 'Chat Admin' },
          { id: 'profile', label: `Profil & Notifikasi (${notifications.filter((n) => !n.is_read).length})` },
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

      {loading && <p className="text-sm text-zinc-400 py-8">Memuat data pesanan...</p>}
      {error && <p className="text-sm text-red-400 py-4">{error}</p>}
      {reviewFeedback && (
        <div className="p-3 rounded-md bg-zinc-900 border border-zinc-700 text-xs text-zinc-200">
          {reviewFeedback}
        </div>
      )}

      {/* TAB: BOOKINGS */}
      {!loading && tab === 'bookings' && (
        <div className="space-y-4">
          {bookings.length === 0 ? (
            <div className="p-10 rounded-xl border border-zinc-800 bg-zinc-900/40 text-center">
              <p className="font-display text-base font-semibold text-white">Belum ada pesanan produksi</p>
              <p className="text-xs text-zinc-400 mt-1 mb-4">
                Mulai jelajahi marketplace talent untuk memesan jadwal produksi pertama Anda.
              </p>
              <button
                type="button"
                onClick={onStartBooking}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md cursor-pointer"
              >
                Buat Booking Sekarang
              </button>
            </div>
          ) : (
            bookings.map((bk) => (
              <div key={bk.id} className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/50 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 font-mono tabular-nums">
                      <span className="text-white font-semibold">{bk.booking_code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{bk.event_date} {bk.start_time} ({bk.duration_hours}j)</span>
                      <span aria-hidden="true">·</span>
                      <span className="uppercase text-blue-400">{bk.status}</span>
                      <span aria-hidden="true">·</span>
                      <span className="uppercase text-zinc-300">Bayar: {bk.payment_status}</span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-white mt-1">
                      {bk.talent_name}
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {bk.category_name} · {bk.job_location}
                    </p>
                  </div>

                  <div className="md:text-right shrink-0 space-y-1">
                    <div className="font-mono text-base font-bold text-white tabular-nums">
                      {formatIDR(bk.total_amount)}
                    </div>
                    <div className="font-mono text-xs text-zinc-400 tabular-nums">
                      Terbayar: {formatIDR(bk.paid_amount)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-zinc-800">
                  <button
                    type="button"
                    onClick={() => onOpenInvoice(bk)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{bk.paid_amount < bk.total_amount ? 'Invoice & Bayar' : 'Lihat Invoice PDF'}</span>
                  </button>

                  {bk.deliverable_url && (
                    <a
                      href={bk.deliverable_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-300 bg-emerald-950/40 border border-emerald-800/60 hover:bg-emerald-900/40 rounded-md"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Unduh Hasil Pekerjaan</span>
                    </a>
                  )}

                  {bk.status === 'completed' && !(bk as BookingRecord & { review?: unknown }).review && (
                    <button
                      type="button"
                      onClick={() => setReviewBookingId(reviewBookingId === bk.id ? null : bk.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-zinc-200 bg-zinc-800 hover:bg-zinc-700 rounded-md cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5 text-amber-400" />
                      <span>Beri Ulasan &amp; Rating</span>
                    </button>
                  )}
                </div>

                {bk.deliverable_notes && (
                  <p className="text-xs text-zinc-400">
                    Catatan Deliverables: <span className="text-zinc-200">{bk.deliverable_notes}</span>
                  </p>
                )}

                {reviewBookingId === bk.id && (
                  <form
                    onSubmit={(e) => handleSubmitReview(e, bk.id)}
                    className="p-4 rounded-lg border border-zinc-700 bg-zinc-950 space-y-3"
                  >
                    <div className="flex items-center gap-3">
                      <label className="text-xs text-zinc-300">Rating:</label>
                      <select
                        value={reviewRating}
                        onChange={(e) => setReviewRating(Number(e.target.value))}
                        className="px-2.5 py-1 text-xs bg-zinc-900 border border-zinc-700 rounded text-white"
                      >
                        <option value={5}>5 - Luar Biasa</option>
                        <option value={4}>4 - Sangat Baik</option>
                        <option value={3}>3 - Cukup</option>
                        <option value={2}>2 - Kurang</option>
                        <option value={1}>1 - Buruk</option>
                      </select>
                    </div>
                    <textarea
                      required
                      rows={2}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Tulis pengalaman kerja sama dengan talent ini..."
                      className="w-full px-3 py-2 text-xs bg-zinc-900 border border-zinc-800 rounded text-white"
                    />
                    <button
                      type="submit"
                      className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded cursor-pointer"
                    >
                      Kirim Ulasan
                    </button>
                  </form>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: CALENDAR */}
      {!loading && tab === 'calendar' && (
        <div className="border border-zinc-800 rounded-xl overflow-hidden bg-zinc-900/40">
          <div className="px-5 py-4 border-b border-zinc-800 flex items-center gap-2 text-sm font-semibold text-white">
            <Calendar className="w-4 h-4 text-blue-400" />
            <span>Jadwal Produksi Terjadwal</span>
          </div>
          {bookings.length === 0 ? (
            <p className="p-8 text-center text-xs text-zinc-400">Belum ada jadwal produksi.</p>
          ) : (
            <div className="divide-y divide-zinc-800">
              {bookings
                .slice()
                .sort((a, b) => a.event_date.localeCompare(b.event_date))
                .map((b) => (
                  <div key={b.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-mono text-white font-semibold tabular-nums">
                        {b.event_date} · {b.start_time} ({b.duration_hours} jam)
                      </div>
                      <div className="text-zinc-400 mt-0.5">
                        {b.talent_name} · {b.job_location}
                      </div>
                    </div>
                    <div className="font-mono text-zinc-300 uppercase">
                      {b.booking_code} · {b.status}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: CHAT ADMIN */}
      {!loading && tab === 'chat' && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-800 flex items-center gap-2 text-sm font-semibold text-white">
            <MessageSquare className="w-4 h-4 text-blue-400" />
            <span>Komunikasi Tim Operasional &amp; Admin ACARAVIA</span>
          </div>
          <div className="p-5 space-y-3 max-h-80 overflow-y-auto">
            {messages.length === 0 ? (
              <p className="text-xs text-zinc-400 text-center py-6">
                Belum ada pesan. Kirim pesan di bawah untuk berdiskusi mengenai jadwal atau pembayaran.
              </p>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-950 text-xs">
                  <div className="flex items-center justify-between text-zinc-400 mb-1">
                    <span className="font-semibold text-white">
                      {m.sender_name} ({m.sender_role})
                    </span>
                    <span className="font-mono tabular-nums">{m.created_at}</span>
                  </div>
                  <p className="text-zinc-200">{m.body}</p>
                </div>
              ))
            )}
          </div>
          <form onSubmit={handleSendMessage} className="p-4 border-t border-zinc-800 bg-zinc-950 flex flex-col sm:flex-row gap-2">
            <select
              value={chatBookingId}
              onChange={(e) => setChatBookingId(e.target.value)}
              className="px-3 py-2 text-xs bg-zinc-900 border border-zinc-800 rounded-md text-zinc-200"
            >
              <option value="">Umum (Tanpa Kode)</option>
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>{b.booking_code}</option>
              ))}
            </select>
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Tulis pesan untuk admin..."
              className="flex-1 px-3.5 py-2 text-xs bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Kirim</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB: PROFILE & NOTIFICATIONS */}
      {!loading && tab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleSaveProfile} className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/40 space-y-4">
            <h3 className="font-display text-base font-semibold text-white">Profil Pengguna</h3>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Nama Lengkap</label>
              <input
                type="text"
                required
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded-md text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Email</label>
              <input
                type="email"
                disabled
                value={user.email}
                className="w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-zinc-500"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Nomor WhatsApp</label>
              <input
                type="text"
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded-md text-white"
              />
            </div>
            {profileSaved && <p className="text-xs text-emerald-400">{profileSaved}</p>}
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md cursor-pointer"
            >
              Simpan Perubahan
            </button>
          </form>

          <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/40 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">Notifikasi Akun</h3>
              <button
                type="button"
                onClick={handleMarkNotificationsRead}
                className="text-xs text-blue-400 hover:underline cursor-pointer"
              >
                Tandai Dibaca
              </button>
            </div>
            <div className="space-y-2.5">
              {notifications.length === 0 ? (
                <p className="text-xs text-zinc-400">Belum ada notifikasi.</p>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="p-3 rounded-lg border border-zinc-800 bg-zinc-950 text-xs">
                    <div className="font-semibold text-white">{n.title}</div>
                    <p className="text-zinc-400 mt-0.5">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
