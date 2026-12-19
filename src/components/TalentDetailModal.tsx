import { useEffect, useState } from 'react';
import { Calendar, ShieldCheck, Star, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatIDR } from '../lib/bookingMath';
import type { TalentPackage, TalentProfile } from '../types';
import { MediaImage } from './MediaImage';

interface TalentDetailModalProps {
  talentId: number;
  onClose: () => void;
  onBookTalent: (talent: TalentProfile, selectedPackage?: TalentPackage) => void;
}

interface DetailedTalent extends TalentProfile {
  bookedSlots?: Array<{ date: string; start_time: string; duration_hours: number }>;
}

export function TalentDetailModal({ talentId, onClose, onBookTalent }: TalentDetailModalProps) {
  const [talent, setTalent] = useState<DetailedTalent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'portfolio' | 'packages' | 'schedule' | 'reviews'>('portfolio');
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiFetch<{ talent: DetailedTalent }>(`/api/talents/${talentId}`)
      .then((res) => {
        if (active) setTalent(res.talent);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Gagal memuat profil talent');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [talentId]);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Detail Profil Talent"
        className="w-full max-w-4xl bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden my-8"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <h2 className="font-display text-lg font-semibold text-white">Profil &amp; Portofolio Talent</h2>
          <button
            type="button"
            aria-label="Tutup profil talent"
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-md border border-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {loading && (
          <div className="p-10 text-center text-sm text-zinc-400">Memuat portofolio dan jadwal talent...</div>
        )}

        {!loading && error && (
          <div className="p-10 text-center text-sm text-red-400">{error}</div>
        )}

        {!loading && talent && (
          <div className="p-6 max-h-[82vh] overflow-y-auto space-y-6">
            {/* Header Summary */}
            <div className="flex flex-col sm:flex-row gap-6 items-start">
              <div className="w-28 h-28 rounded-xl overflow-hidden border border-zinc-800 shrink-0 bg-zinc-900">
                <MediaImage
                  src={talent.avatar_url}
                  alt={talent.display_name}
                  fallbackTitle={talent.display_name}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 mb-1.5">
                  <span>{talent.category_name}</span>
                  <span aria-hidden="true">·</span>
                  <span>{talent.city}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums text-zinc-200">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    {talent.rating_avg.toFixed(1)} ({talent.review_count} ulasan)
                  </span>
                  {talent.is_verified === 1 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-blue-400 font-medium">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Terverifikasi
                      </span>
                    </>
                  )}
                </div>
                <h3 className="font-display text-2xl font-bold text-white">{talent.display_name}</h3>
                <p className="text-sm text-zinc-300 mt-1">{talent.specialty}</p>
                <p className="text-sm text-zinc-400 mt-3 leading-relaxed">{talent.bio}</p>
              </div>
              <div className="shrink-0 sm:text-right">
                <div className="text-xs text-zinc-400">Tarif per jam</div>
                <div className="font-mono text-xl font-bold text-white tabular-nums">
                  {formatIDR(talent.hourly_rate)}
                </div>
                <button
                  type="button"
                  onClick={() => onBookTalent(talent)}
                  className="mt-3 px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md cursor-pointer whitespace-nowrap"
                >
                  Booking Talent Ini
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-1 p-1 bg-zinc-900 rounded-lg border border-zinc-800 overflow-x-auto">
              {[
                { id: 'portfolio', label: `Portofolio (${talent.portfolios?.length || 0})` },
                { id: 'packages', label: `Paket Layanan (${talent.packages?.length || 0})` },
                { id: 'schedule', label: 'Kalender Jadwal' },
                { id: 'reviews', label: `Ulasan (${talent.reviews?.length || 0})` },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id as typeof tab)}
                  className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    tab === item.id ? 'bg-zinc-950 text-white border border-zinc-700' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Tab: Portfolios */}
            {tab === 'portfolio' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(talent.portfolios || []).length === 0 ? (
                  <p className="text-sm text-zinc-400 col-span-2 py-6 text-center">Belum ada item portofolio.</p>
                ) : (
                  (talent.portfolios || []).map((pf) => (
                    <div key={pf.id} className="rounded-lg border border-zinc-800 bg-zinc-900/50 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setLightboxUrl(pf.media_url)}
                        className="w-full aspect-[4/3] block bg-zinc-900 overflow-hidden cursor-pointer"
                      >
                        {pf.media_type === 'video' ? (
                          <video src={pf.media_url} controls className="w-full h-full object-cover" />
                        ) : (
                          <MediaImage
                            src={pf.media_url}
                            alt={pf.title}
                            fallbackTitle={pf.title}
                            className="w-full h-full object-cover hover:scale-[1.02] transition-transform"
                          />
                        )}
                      </button>
                      <div className="p-4">
                        <div className="text-xs text-zinc-400">
                          {pf.category_name} · {pf.client_name || 'Produksi Mandiri'} · {pf.year}
                        </div>
                        <h4 className="font-display text-sm font-semibold text-white mt-1">{pf.title}</h4>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Tab: Packages */}
            {tab === 'packages' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(talent.packages || []).map((pkg) => (
                  <div key={pkg.id} className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-5 flex flex-col justify-between">
                    <div>
                      <div className="text-xs text-zinc-400 font-mono tabular-nums mb-1">
                        Durasi {pkg.duration_hours} jam
                      </div>
                      <h4 className="font-display text-base font-semibold text-white">{pkg.name}</h4>
                      <p className="text-xs text-zinc-400 mt-2 leading-relaxed">{pkg.description}</p>
                      <p className="text-xs text-zinc-300 mt-3 pt-3 border-t border-zinc-800">
                        Output: {pkg.deliverables}
                      </p>
                    </div>
                    <div className="mt-5 pt-3 border-t border-zinc-800 flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-bold text-white tabular-nums">
                        {formatIDR(pkg.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onBookTalent(talent, pkg)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md cursor-pointer"
                      >
                        Pilih Paket
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Tab: Schedule */}
            {tab === 'schedule' && (
              <div className="space-y-3">
                <p className="text-xs text-zinc-400 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-blue-400" />
                  <span>Slot waktu di bawah ini sudah terisi atau diblokir. Tanggal lainnya tersedia untuk pemesanan.</span>
                </p>
                <div className="border border-zinc-800 rounded-lg divide-y divide-zinc-800 bg-zinc-900/40">
                  {(talent.bookedSlots || []).length === 0 && (talent.availability || []).length === 0 ? (
                    <div className="p-6 text-center text-xs text-zinc-400">
                      Seluruh tanggal ke depan tersedia.
                    </div>
                  ) : (
                    <>
                      {(talent.bookedSlots || []).map((b, idx) => (
                        <div key={`b-${idx}`} className="px-4 py-3 flex items-center justify-between text-xs">
                          <span className="font-mono text-white tabular-nums">{b.date} · {b.start_time} ({b.duration_hours} jam)</span>
                          <span className="text-amber-400 font-medium">Terjadwal (Booked)</span>
                        </div>
                      ))}
                      {(talent.availability || [])
                        .filter((a) => a.status === 'blocked')
                        .map((a) => (
                          <div key={`a-${a.id}`} className="px-4 py-3 flex items-center justify-between text-xs">
                            <span className="font-mono text-zinc-300 tabular-nums">{a.date} · {a.start_time} - {a.end_time}</span>
                            <span className="text-zinc-400">Diblokir · {a.note || 'Tidak tersedia'}</span>
                          </div>
                        ))}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Tab: Reviews */}
            {tab === 'reviews' && (
              <div className="space-y-3">
                {(talent.reviews || []).length === 0 ? (
                  <p className="text-sm text-zinc-400 py-6 text-center">Belum ada ulasan klien.</p>
                ) : (
                  (talent.reviews || []).map((rev) => (
                    <div key={rev.id} className="p-4 rounded-lg border border-zinc-800 bg-zinc-900/40">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="font-semibold text-white">{rev.customer_name}</span>
                        <span className="inline-flex items-center gap-1 font-mono text-amber-400 tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-amber-400" />
                          {rev.rating}.0
                        </span>
                      </div>
                      <p className="text-sm text-zinc-300 leading-relaxed">{rev.comment}</p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-6"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            aria-label="Tutup lightbox"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-6 right-6 p-2 bg-zinc-900 text-white rounded-md border border-zinc-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img src={lightboxUrl} alt="Preview portofolio" className="max-w-full max-h-[85vh] rounded-lg object-contain" />
        </div>
      )}
    </div>
  );
}
