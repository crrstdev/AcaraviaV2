import { ChevronLeft, ChevronRight, ShieldCheck, Star } from 'lucide-react';
import { formatIDR } from '../lib/bookingMath';
import type { ServiceCategory, TalentProfile } from '../types';
import { MediaImage } from './MediaImage';

interface TalentMarketplaceProps {
  talents: TalentProfile[];
  categories: ServiceCategory[];
  loading: boolean;
  error: string | null;
  page: number;
  totalPages: number;
  totalCount: number;
  maxPrice: number;
  minRating: number;
  selectedCategory: string;
  selectedCity: string;
  selectedDate: string;
  onMaxPriceChange: (v: number) => void;
  onMinRatingChange: (v: number) => void;
  onCategoryChange: (v: string) => void;
  onCityChange: (v: string) => void;
  onDateChange: (v: string) => void;
  onResetFilters: () => void;
  onPageChange: (p: number) => void;
  onRetry: () => void;
  onInspectTalent: (talent: TalentProfile) => void;
  onBookTalent: (talent: TalentProfile) => void;
}

export function TalentMarketplace({
  talents,
  categories,
  loading,
  error,
  page,
  totalPages,
  totalCount,
  maxPrice,
  minRating,
  selectedCategory,
  selectedCity,
  selectedDate,
  onMaxPriceChange,
  onMinRatingChange,
  onCategoryChange,
  onCityChange,
  onDateChange,
  onResetFilters,
  onPageChange,
  onRetry,
  onInspectTalent,
  onBookTalent,
}: TalentMarketplaceProps) {
  return (
    <section id="talents-section" className="border-b border-zinc-800/80 bg-zinc-950 py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              02. Marketplace Talent &amp; Kru Terverifikasi
            </h2>
            <p className="text-sm text-zinc-400 mt-2">
              {totalCount} profesional produksi tersedia untuk pemesanan terjadwal.
            </p>
          </div>

          {/* Filter Toolbar */}
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter kategori talent"
              value={selectedCategory}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="px-3 py-2 text-xs bg-zinc-900 border border-zinc-800 rounded-md text-zinc-200 focus:outline-none focus:border-blue-500"
            >
              <option value="all">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>{c.name}</option>
              ))}
            </select>

            <select
              aria-label="Filter kota talent"
              value={selectedCity}
              onChange={(e) => onCityChange(e.target.value)}
              className="px-3 py-2 text-xs bg-zinc-900 border border-zinc-800 rounded-md text-zinc-200 focus:outline-none focus:border-blue-500"
            >
              <option value="all">Semua Kota</option>
              <option value="Jakarta">Jakarta</option>
              <option value="Bali">Bali</option>
              <option value="Bandung">Bandung</option>
              <option value="Surabaya">Surabaya</option>
              <option value="Yogyakarta">Yogyakarta</option>
            </select>

            <select
              aria-label="Filter tarif maksimal per jam"
              value={String(maxPrice)}
              onChange={(e) => onMaxPriceChange(Number(e.target.value))}
              className="px-3 py-2 text-xs bg-zinc-900 border border-zinc-800 rounded-md text-zinc-200 focus:outline-none focus:border-blue-500"
            >
              <option value="0">Semua Tarif / Jam</option>
              <option value="450000">Maks Rp 450.000 / jam</option>
              <option value="600000">Maks Rp 600.000 / jam</option>
              <option value="850000">Maks Rp 850.000 / jam</option>
            </select>

            <select
              aria-label="Filter rating minimal"
              value={String(minRating)}
              onChange={(e) => onMinRatingChange(Number(e.target.value))}
              className="px-3 py-2 text-xs bg-zinc-900 border border-zinc-800 rounded-md text-zinc-200 focus:outline-none focus:border-blue-500"
            >
              <option value="0">Semua Rating</option>
              <option value="4.8">Rating 4.8+</option>
              <option value="4.5">Rating 4.5+</option>
            </select>

            <input
              type="date"
              aria-label="Filter tanggal tersedia"
              value={selectedDate}
              onChange={(e) => onDateChange(e.target.value)}
              className="px-3 py-2 text-xs bg-zinc-900 border border-zinc-800 rounded-md text-zinc-200 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="talent-loading">
            {[1, 2, 3].map((n) => (
              <div key={n} className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 animate-pulse">
                <div className="aspect-[4/3] w-full rounded-lg bg-zinc-800 mb-4" />
                <div className="h-4 w-2/3 bg-zinc-800 rounded mb-2" />
                <div className="h-3 w-1/2 bg-zinc-800 rounded mb-4" />
                <div className="h-9 w-full bg-zinc-800 rounded" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="rounded-xl border border-red-900/60 bg-red-950/20 p-8 text-center">
            <p className="text-sm text-red-300 font-medium mb-3">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="px-4 py-2 text-xs font-semibold text-white bg-zinc-800 hover:bg-zinc-700 rounded-md cursor-pointer"
            >
              Muat Ulang Data
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && talents.length === 0 && (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-10 text-center">
            <p className="font-display text-lg font-semibold text-white">
              Tidak ada talent yang sesuai dengan filter Anda
            </p>
            <p className="text-sm text-zinc-400 mt-1.5 mb-5">
              Coba ubah kota, kategori layanan, atau perluas batas tarif per jam.
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md cursor-pointer"
            >
              Reset Semua Filter
            </button>
          </div>
        )}

        {/* Populated Talent Grid */}
        {!loading && !error && talents.length > 0 && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="talent-grid">
              {talents.map((talent) => (
                <article
                  key={talent.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden flex flex-col justify-between transition-colors hover:border-zinc-700"
                >
                  <div>
                    <div className="aspect-[4/3] w-full bg-zinc-900 overflow-hidden border-b border-zinc-800 relative">
                      <MediaImage
                        src={talent.avatar_url}
                        alt={talent.display_name}
                        fallbackTitle={talent.display_name}
                        className="w-full h-full object-cover object-top"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/75 via-transparent to-transparent pointer-events-none" />
                      <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-zinc-200">
                        <span>{talent.city}</span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                          {talent.rating_avg.toFixed(1)} ({talent.review_count})
                        </span>
                      </div>
                    </div>

                    <div className="p-5">
                      <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1.5">
                        <span>{talent.category_name}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{talent.experience_years} thn pengalaman</span>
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

                      <h3 className="font-display text-lg font-semibold text-white leading-snug">
                        {talent.display_name}
                      </h3>
                      <p className="text-xs text-zinc-400 mt-1">{talent.specialty}</p>
                      <p className="text-xs text-zinc-400 mt-3 leading-relaxed line-clamp-2">
                        {talent.bio}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-4 border-t border-zinc-800/80 space-y-3">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="text-zinc-400">Mulai dari</span>
                      <div className="text-right">
                        <span className="font-mono text-sm font-semibold text-white tabular-nums">
                          {formatIDR(talent.hourly_rate)}
                        </span>
                        <span className="text-zinc-400">{' / jam '}</span>
                        <span className="text-zinc-600 mx-1" aria-hidden="true">·</span>
                        <span className="font-mono text-zinc-300 tabular-nums">
                          {' '}{formatIDR(talent.daily_rate)} / hari
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => onInspectTalent(talent)}
                        className="px-3 py-2 text-xs font-medium text-zinc-200 bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Lihat Portofolio
                      </button>
                      <button
                        type="button"
                        onClick={() => onBookTalent(talent)}
                        className="px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Booking Talent
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-between border-t border-zinc-800 pt-6">
                <p className="text-xs text-zinc-400 font-mono tabular-nums">
                  Halaman {page} dari {totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => onPageChange(page - 1)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-zinc-200 bg-zinc-900 border border-zinc-800 rounded-md disabled:opacity-40 hover:bg-zinc-800 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Sebelumnya</span>
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => onPageChange(page + 1)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-zinc-200 bg-zinc-900 border border-zinc-800 rounded-md disabled:opacity-40 hover:bg-zinc-800 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>Berikutnya</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
