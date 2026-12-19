import { formatIDR } from '../lib/bookingMath';
import type { EquipmentItem, ServiceCategory } from '../types';
import { MediaImage } from './MediaImage';

interface CategoriesAndEquipmentProps {
  categories: ServiceCategory[];
  equipment: EquipmentItem[];
  selectedCategory: string;
  onSelectCategory: (slug: string) => void;
  onBookWithEquipment: (equipmentItem: EquipmentItem) => void;
}

export function CategoriesSection({
  categories,
  selectedCategory,
  onSelectCategory,
}: Pick<CategoriesAndEquipmentProps, 'categories' | 'selectedCategory' | 'onSelectCategory'>) {
  return (
    <section id="categories-section" className="border-b border-zinc-800/80 bg-zinc-950 py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              01. Spesialisasi Layanan Produksi
            </h2>
            <p className="text-sm text-zinc-400 mt-2 max-w-2xl">
              Pilih disiplin kru produksi atau layanan dokumentasi sesuai kebutuhan proyek Anda. Klik kategori untuk menyaring talent secara langsung.
            </p>
          </div>
          {selectedCategory !== 'all' && (
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className="text-xs font-medium text-blue-400 hover:text-blue-300 underline underline-offset-4 self-start md:self-auto cursor-pointer"
            >
              Tampilkan Semua Kategori
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat, idx) => {
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.slug)}
                className={`text-left p-5 rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  active
                    ? 'bg-zinc-900 border-blue-500'
                    : 'bg-zinc-900/50 border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-zinc-500 mb-2">
                  <span className="font-mono tabular-nums">{String(idx + 1).padStart(2, '0')}</span>
                  <span className="font-mono tabular-nums text-zinc-400">
                    Mulai {formatIDR(cat.starting_price)}
                  </span>
                </div>
                <h3 className="font-display text-base font-semibold text-white leading-snug">
                  {cat.name}
                </h3>
                <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed line-clamp-2">
                  {cat.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function EquipmentSection({
  equipment,
  onBookWithEquipment,
}: Pick<CategoriesAndEquipmentProps, 'equipment' | 'onBookWithEquipment'>) {
  return (
    <section id="equipment-section" className="border-b border-zinc-800/80 bg-zinc-950 py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="mb-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            03. Rental Kamera, Lensa, Drone &amp; Lighting
          </h2>
          <p className="text-sm text-zinc-400 mt-2 max-w-2xl">
            Tambahkan unit peralatan produksi berstandar sinema langsung ke jadwal booking talent Anda.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {equipment.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[4/3] w-full bg-zinc-900 overflow-hidden border-b border-zinc-800">
                  <MediaImage
                    src={item.image_url}
                    alt={item.name}
                    fallbackTitle={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1.5">
                    <span>{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.brand}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">Stok {item.stock_qty}</span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-white leading-snug">
                    {item.name}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                    {item.specs}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-3 border-t border-zinc-800/80 flex items-center justify-between gap-4">
                <div>
                  <span className="font-mono text-sm font-semibold text-white tabular-nums">
                    {formatIDR(item.daily_rate)}
                  </span>
                  <span className="text-xs text-zinc-400"> / hari</span>
                </div>
                <button
                  type="button"
                  onClick={() => onBookWithEquipment(item)}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-zinc-800 hover:bg-blue-600 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Tambahkan ke Booking
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
