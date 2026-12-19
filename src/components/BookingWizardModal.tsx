import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Minus, Plus, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { calculateBookingPricing, formatIDR } from '../lib/bookingMath';
import type {
  AuthUser,
  BookingRecord,
  EquipmentItem,
  PromoCode,
  ServiceCategory,
  TalentPackage,
  TalentProfile,
} from '../types';

interface BookingWizardModalProps {
  user: AuthUser | null;
  categories: ServiceCategory[];
  talents: TalentProfile[];
  equipment: EquipmentItem[];
  initialTalent?: TalentProfile | null;
  initialPackage?: TalentPackage | null;
  initialEquipment?: EquipmentItem | null;
  platformFeeRate: number;
  commissionRate: number;
  dpPercent: number;
  onClose: () => void;
  onRequireAuth: () => void;
  onBookingCreated: (booking: BookingRecord) => void;
}

export function BookingWizardModal({
  user,
  categories,
  talents,
  equipment,
  initialTalent,
  initialPackage,
  initialEquipment,
  platformFeeRate,
  commissionRate,
  dpPercent,
  onClose,
  onRequireAuth,
  onBookingCreated,
}: BookingWizardModalProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1-3: Category, Talent, Location
  const [categoryId, setCategoryId] = useState<number>(
    initialTalent?.category_id || categories[0]?.id || 1
  );
  const [talentId, setTalentId] = useState<number>(
    initialTalent?.id || talents[0]?.id || 1
  );
  const [jobLocation, setJobLocation] = useState('');

  // Step 4-5: Date, Time, Duration + Conflict check
  const [eventDate, setEventDate] = useState('2026-12-26');
  const [startTime, setStartTime] = useState('09:00');
  const [durationHours, setDurationHours] = useState<number>(
    initialPackage?.duration_hours || 8
  );
  const [availabilityCheck, setAvailabilityCheck] = useState<{
    checking: boolean;
    available: boolean | null;
    reason?: string;
  }>({ checking: false, available: null });

  // Step 6-7: Package & Extra Equipment
  const [talentPackages, setTalentPackages] = useState<TalentPackage[]>(
    initialTalent?.packages || []
  );
  const [packageId, setPackageId] = useState<number | null>(initialPackage?.id || null);
  const [equipQty, setEquipQty] = useState<Record<number, number>>(() =>
    initialEquipment ? { [initialEquipment.id]: 1 } : {}
  );
  const [notes, setNotes] = useState('');

  // Step 8-11: Promo, Invoice Preview, DP/Full, Confirm
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);
  const [promoMessage, setPromoMessage] = useState<string | null>(null);
  const [paymentPlan, setPaymentPlan] = useState<'dp' | 'full'>('dp');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const selectedTalent = useMemo(
    () => talents.find((t) => t.id === talentId) || initialTalent || talents[0] || null,
    [talents, talentId, initialTalent]
  );

  // Load talent packages whenever talentId changes
  useEffect(() => {
    if (!talentId) return;
    apiFetch<{ talent: TalentProfile }>(`/api/talents/${talentId}`)
      .then((res) => {
        const pkgs = res.talent.packages || [];
        setTalentPackages(pkgs);
        if (initialPackage && initialTalent?.id === talentId) {
          setPackageId(initialPackage.id);
        } else {
          setPackageId(pkgs[0]?.id || null);
        }
      })
      .catch(() => {});
  }, [talentId, initialPackage, initialTalent]);

  // Run server-side availability verification whenever schedule inputs change
  useEffect(() => {
    if (!talentId || !eventDate || !startTime || !durationHours) return;
    let active = true;
    setAvailabilityCheck({ checking: true, available: null });
    apiFetch<{ available: boolean; reason?: string }>(`/api/talents/${talentId}/check-availability`, {
      method: 'POST',
      body: JSON.stringify({ date: eventDate, startTime, durationHours }),
    })
      .then((res) => {
        if (active) {
          setAvailabilityCheck({ checking: false, available: res.available, reason: res.reason });
        }
      })
      .catch(() => {
        if (active) setAvailabilityCheck({ checking: false, available: true });
      });
    return () => {
      active = false;
    };
  }, [talentId, eventDate, startTime, durationHours]);

  const selectedPackage = useMemo(
    () => talentPackages.find((p) => p.id === packageId) || null,
    [talentPackages, packageId]
  );

  const selectedEquipmentItems = useMemo(() => {
    return Object.entries(equipQty)
      .filter(([, qty]) => qty > 0)
      .map(([idStr, qty]) => {
        const eq = equipment.find((e) => e.id === Number(idStr));
        return eq ? { equipment: eq, quantity: qty } : null;
      })
      .filter(Boolean) as Array<{ equipment: EquipmentItem; quantity: number }>;
  }, [equipQty, equipment]);

  const pricing = useMemo(() => {
    return calculateBookingPricing({
      baseRate: selectedTalent?.hourly_rate || 400000,
      durationHours,
      packagePrice: selectedPackage?.price || null,
      packageDurationHours: selectedPackage?.duration_hours || null,
      equipmentItems: selectedEquipmentItems.map((item) => ({
        dailyRate: item.equipment.daily_rate,
        quantity: item.quantity,
      })),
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
  }, [
    selectedTalent,
    durationHours,
    selectedPackage,
    selectedEquipmentItems,
    platformFeeRate,
    commissionRate,
    dpPercent,
    appliedPromo,
  ]);

  const handleApplyPromo = async () => {
    setPromoMessage(null);
    if (!promoInput.trim()) {
      setAppliedPromo(null);
      return;
    }
    try {
      const res = await apiFetch<{ promo: PromoCode }>('/api/promo/validate', {
        method: 'POST',
        body: JSON.stringify({ code: promoInput.trim(), subtotal: pricing.subtotal }),
      });
      setAppliedPromo(res.promo);
      setPromoMessage(`Kode ${res.promo.code} diterapkan.`);
    } catch (err) {
      setAppliedPromo(null);
      setPromoMessage(err instanceof Error ? err.message : 'Kode promo tidak valid.');
    }
  };

  const handleConfirmBooking = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!jobLocation.trim()) {
      setSubmitError('Lokasi pekerjaan wajib diisi.');
      return;
    }
    if (availabilityCheck.available === false) {
      setSubmitError(availabilityCheck.reason || 'Jadwal bentrok, pilih tanggal/jam lain.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await apiFetch<{ booking: BookingRecord }>('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          talentId,
          categoryId,
          packageId: selectedPackage?.id || null,
          jobLocation: jobLocation.trim(),
          eventDate,
          startTime,
          durationHours,
          equipmentSelections: selectedEquipmentItems.map((i) => ({
            equipmentId: i.equipment.id,
            quantity: i.quantity,
          })),
          paymentPlan,
          promoCode: appliedPromo?.code || null,
          notes,
        }),
      });
      onBookingCreated(res.booking);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Gagal membuat pesanan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Alur Booking Produksi ACARAVIA"
        className="w-full max-w-4xl bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden my-6"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Booking Produksi &amp; Sewa Kru</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Langkah {step} dari 4 · Validasi jadwal &amp; kalkulasi biaya real-time
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup form booking"
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-md border border-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Stepper Bar */}
        <div className="grid grid-cols-4 border-b border-zinc-800 bg-zinc-900/50 text-xs">
          {[
            { num: 1, label: '01. Layanan & Lokasi' },
            { num: 2, label: '02. Jadwal & Durasi' },
            { num: 3, label: '03. Paket & Alat' },
            { num: 4, label: '04. Invoice & Bayar' },
          ].map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num as 1 | 2 | 3 | 4)}
              className={`py-3 px-2 text-center font-medium border-b-2 transition-colors cursor-pointer truncate ${
                step === s.num
                  ? 'border-blue-500 text-white bg-zinc-900'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="p-6 max-h-[72vh] overflow-y-auto space-y-6">
          {/* STAGE 1: Category, Talent, Location */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <label htmlFor="bk-category" className="block text-xs font-medium text-zinc-400 mb-1.5">
                  1. Pilih Kategori Layanan
                </label>
                <select
                  id="bk-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="bk-talent" className="block text-xs font-medium text-zinc-400 mb-1.5">
                  2. Pilih Talent atau Kru Terverifikasi
                </label>
                <select
                  id="bk-talent"
                  value={talentId}
                  onChange={(e) => setTalentId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
                >
                  {talents.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.display_name} — {t.city} ({formatIDR(t.hourly_rate)}/jam)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="bk-location" className="block text-xs font-medium text-zinc-400 mb-1.5">
                  3. Tentukan Lokasi Pekerjaan (Alamat Lengkap / Venue)
                </label>
                <input
                  id="bk-location"
                  type="text"
                  required
                  value={jobLocation}
                  onChange={(e) => setJobLocation(e.target.value)}
                  placeholder="Contoh: Studio Dharmawangsa Lt. 2, Jakarta Selatan"
                  className="w-full px-3.5 py-2.5 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}

          {/* STAGE 2: Date, Time, Duration + Anti-Double-Booking Validation */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="bk-date" className="block text-xs font-medium text-zinc-400 mb-1.5">
                    4. Tanggal Pelaksanaan
                  </label>
                  <input
                    id="bk-date"
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="bk-time" className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Jam Mulai (Call Time)
                  </label>
                  <input
                    id="bk-time"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="bk-duration" className="block text-xs font-medium text-zinc-400 mb-1.5">
                    5. Durasi Pekerjaan (Jam)
                  </label>
                  <input
                    id="bk-duration"
                    type="number"
                    min={1}
                    max={24}
                    value={durationHours}
                    onChange={(e) => setDurationHours(Math.max(1, Number(e.target.value || 1)))}
                    className="w-full px-3.5 py-2.5 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white font-mono tabular-nums focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Real-time Conflict Check Banner */}
              <div className="p-4 rounded-lg border border-zinc-800 bg-zinc-900/60">
                {availabilityCheck.checking ? (
                  <p className="text-xs text-zinc-400">Memeriksa ketersediaan jadwal di server...</p>
                ) : availabilityCheck.available === false ? (
                  <div className="flex items-start gap-2.5 text-xs text-red-300">
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-red-200">Konflik Jadwal Terdeteksi</p>
                      <p className="mt-0.5">{availabilityCheck.reason}</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 text-xs text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Jadwal tersedia untuk {selectedTalent?.display_name} pada {eventDate} pukul {startTime}.</span>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="bk-notes" className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Brief Produksi / Catatan Tambahan
                </label>
                <textarea
                  id="bk-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Jelaskan konsep visual, jumlah narasumber, atau kebutuhan teknis lokasi..."
                  className="w-full px-3.5 py-2.5 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}

          {/* STAGE 3: Package & Extra Equipment */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xs font-medium text-zinc-400 mb-3">
                  6. Pilih Paket Layanan (atau Tarif Per Jam)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPackageId(null)}
                    className={`p-4 text-left rounded-lg border transition-colors cursor-pointer ${
                      packageId === null ? 'border-blue-500 bg-zinc-900' : 'border-zinc-800 bg-zinc-900/40 hover:border-zinc-700'
                    }`}
                  >
                    <div className="font-display text-sm font-semibold text-white">Tarif Fleksibel Per Jam</div>
                    <div className="font-mono text-xs text-blue-400 mt-1 tabular-nums">
                      {formatIDR(selectedTalent?.hourly_rate || 400000)} / jam × {durationHours} jam
                    </div>
                  </button>

                  {talentPackages.map((pkg) => (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => {
                        setPackageId(pkg.id);
                        setDurationHours(pkg.duration_hours);
                      }}
                      className={`p-4 text-left rounded-lg border transition-colors cursor-pointer ${
                        packageId === pkg.id ? 'border-blue-500 bg-zinc-900' : 'border-zinc-800 bg-zinc-900/40 hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-semibold text-white">{pkg.name}</span>
                        <span className="font-mono text-xs text-blue-400 tabular-nums">{formatIDR(pkg.price)}</span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-1 line-clamp-2">{pkg.deliverables}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-medium text-zinc-400 mb-3">
                  7. Tambahkan Peralatan Produksi Opsional
                </h3>
                <div className="border border-zinc-800 rounded-lg divide-y divide-zinc-800 bg-zinc-900/40">
                  {equipment.map((eq) => {
                    const qty = equipQty[eq.id] || 0;
                    return (
                      <div key={eq.id} className="px-4 py-3 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-white truncate">{eq.name}</div>
                          <div className="text-xs text-zinc-400 font-mono tabular-nums">
                            {eq.category} · {formatIDR(eq.daily_rate)} / hari · Stok {eq.stock_qty}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            aria-label={`Kurangi ${eq.name}`}
                            onClick={() => setEquipQty((prev) => ({ ...prev, [eq.id]: Math.max(0, (prev[eq.id] || 0) - 1) }))}
                            className="p-1.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-300 hover:text-white cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center font-mono text-xs text-white tabular-nums">{qty}</span>
                          <button
                            type="button"
                            aria-label={`Tambah ${eq.name}`}
                            onClick={() =>
                              setEquipQty((prev) => ({
                                ...prev,
                                [eq.id]: Math.min(eq.stock_qty, (prev[eq.id] || 0) + 1),
                              }))
                            }
                            className="p-1.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-300 hover:text-white cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STAGE 4: Auto Pricing, Promo, Invoice Preview, Payment Plan & Confirm */}
          {step === 4 && (
            <div className="space-y-6">
              {/* Promo Code */}
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Kode promo (coba: ACARAVIA10 atau SHOOT500K)"
                  className="flex-1 px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white uppercase placeholder:normal-case focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="px-4 py-2 text-xs font-semibold text-white bg-zinc-800 hover:bg-zinc-700 rounded-md cursor-pointer whitespace-nowrap"
                >
                  Terapkan Promo
                </button>
              </div>
              {promoMessage && (
                <p className={`text-xs ${appliedPromo ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {promoMessage}
                </p>
              )}

              {/* Invoice Preview */}
              <div className="p-5 rounded-lg border border-zinc-800 bg-zinc-900/60 space-y-3">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <div>
                    <div className="text-xs text-zinc-400">9. Ringkasan Invoice Sementara</div>
                    <div className="font-display text-base font-semibold text-white mt-0.5">
                      {selectedTalent?.display_name}
                    </div>
                  </div>
                  <div className="text-right text-xs text-zinc-400 font-mono tabular-nums">
                    <div>{eventDate} · {startTime}</div>
                    <div>{durationHours} Jam · {jobLocation || 'Lokasi belum diisi'}</div>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-zinc-300">
                    <span>{selectedPackage ? selectedPackage.name : `Jasa Talent (${durationHours} jam)`}</span>
                    <span className="font-mono tabular-nums">{formatIDR(pricing.serviceSubtotal)}</span>
                  </div>
                  {pricing.overtimeHours > 0 && (
                    <div className="flex justify-between text-zinc-300">
                      <span>Overtime ({pricing.overtimeHours} jam)</span>
                      <span className="font-mono tabular-nums">{formatIDR(pricing.overtimeAmount)}</span>
                    </div>
                  )}
                  {selectedEquipmentItems.map((eq) => (
                    <div key={eq.equipment.id} className="flex justify-between text-zinc-300">
                      <span>{eq.equipment.name} × {eq.quantity}</span>
                      <span className="font-mono tabular-nums">
                        {formatIDR(eq.equipment.daily_rate * eq.quantity * Math.max(1, Math.ceil(durationHours / 12)))}
                      </span>
                    </div>
                  ))}
                  {pricing.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Diskon Promo ({appliedPromo?.code})</span>
                      <span className="font-mono tabular-nums">-{formatIDR(pricing.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-zinc-400">
                    <span>Biaya Layanan Platform ({Math.round(platformFeeRate * 100)}%)</span>
                    <span className="font-mono tabular-nums">{formatIDR(pricing.platformFee)}</span>
                  </div>
                  <div className="flex justify-between text-white font-semibold text-sm pt-2 border-t border-zinc-800">
                    <span>Total Tagihan</span>
                    <span className="font-mono tabular-nums">{formatIDR(pricing.totalAmount)}</span>
                  </div>
                </div>
              </div>

              {/* Step 10: DP or Lunas */}
              <div>
                <h3 className="text-xs font-medium text-zinc-400 mb-2.5">10. Skema Pembayaran</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentPlan('dp')}
                    className={`p-4 text-left rounded-lg border cursor-pointer ${
                      paymentPlan === 'dp' ? 'border-blue-500 bg-zinc-900' : 'border-zinc-800 bg-zinc-900/40'
                    }`}
                  >
                    <div className="font-display text-sm font-semibold text-white">Down Payment ({dpPercent}%)</div>
                    <div className="font-mono text-sm text-blue-400 mt-1 tabular-nums">{formatIDR(pricing.dpAmount)}</div>
                    <div className="text-xs text-zinc-400 mt-1">Sisa {formatIDR(pricing.remainingBalance)} dilunasi sebelum hari-H.</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentPlan('full')}
                    className={`p-4 text-left rounded-lg border cursor-pointer ${
                      paymentPlan === 'full' ? 'border-blue-500 bg-zinc-900' : 'border-zinc-800 bg-zinc-900/40'
                    }`}
                  >
                    <div className="font-display text-sm font-semibold text-white">Pembayaran Lunas (100%)</div>
                    <div className="font-mono text-sm text-blue-400 mt-1 tabular-nums">{formatIDR(pricing.totalAmount)}</div>
                    <div className="text-xs text-zinc-400 mt-1">Prioritas konfirmasi jadwal langsung.</div>
                  </button>
                </div>
              </div>

              {!user && (
                <div className="p-3.5 rounded-lg border border-amber-800/60 bg-amber-950/20 text-xs text-amber-200 flex items-center justify-between gap-3">
                  <span>Anda perlu masuk akun customer untuk mengunci jadwal &amp; menerbitkan invoice resmi.</span>
                  <button
                    type="button"
                    onClick={onRequireAuth}
                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold rounded cursor-pointer whitespace-nowrap"
                  >
                    Masuk / Daftar
                  </button>
                </div>
              )}

              {submitError && (
                <div className="p-3 rounded-md bg-red-950/40 border border-red-900 text-xs text-red-300">
                  {submitError}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="px-6 py-4 border-t border-zinc-800 bg-zinc-900/40 flex items-center justify-between gap-4">
          <div className="text-xs text-zinc-400">
            Estimasi Total:{' '}
            <span className="font-mono text-sm font-semibold text-white tabular-nums">
              {formatIDR(pricing.totalAmount)}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                className="px-4 py-2 text-xs font-medium text-zinc-200 bg-zinc-900 border border-zinc-700 rounded-md hover:bg-zinc-800 cursor-pointer"
              >
                Kembali
              </button>
            )}
            {step < 4 ? (
              <button
                type="button"
                onClick={() => {
                  if (step === 1 && !jobLocation.trim()) {
                    setJobLocation('Jakarta Pusat Studio');
                  }
                  setStep((s) => (s + 1) as 1 | 2 | 3 | 4);
                }}
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md cursor-pointer"
              >
                Lanjutkan
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting || availabilityCheck.available === false}
                onClick={handleConfirmBooking}
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Memproses Booking...' : '11. Konfirmasi & Terbitkan Invoice'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
