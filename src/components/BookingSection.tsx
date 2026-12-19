import { type FormEvent, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, ExternalLink, MessageCircle, RotateCcw } from 'lucide-react';
import {
  BOOKING_SERVICE_OPTIONS,
  SITE_CONFIG,
  type BookingServiceOption,
} from '../config/siteConfig';
import {
  buildBookingWhatsappMessage,
  buildWhatsappUrl,
  validateBookingForm,
  type BookingFormData,
} from '../utils/whatsapp';

export interface BookingPrefill {
  serviceType?: BookingServiceOption;
  details?: string;
  notes?: string;
}

interface BookingSectionProps {
  prefill?: BookingPrefill | null;
}

const INITIAL_FORM: BookingFormData = {
  fullName: '',
  whatsapp: '',
  serviceType: 'Wedding Mahar Photography',
  eventDate: '',
  eventLocation: '',
  details: '',
  notes: '',
};

export function BookingSection({ prefill }: BookingSectionProps) {
  const prefersReduced = useReducedMotion();
  const [form, setForm] = useState<BookingFormData>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof BookingFormData, string>>>({});
  const [submittedSummary, setSubmittedSummary] = useState<{
    data: BookingFormData;
    message: string;
    waUrl: string;
  } | null>(null);

  useEffect(() => {
    if (!prefill) return;
    setSubmittedSummary(null);
    setForm((prev) => ({
      ...prev,
      serviceType: prefill.serviceType ?? prev.serviceType,
      details: prefill.details ?? prev.details,
      notes: prefill.notes ?? prev.notes,
    }));
  }, [prefill]);

  const updateField = <K extends keyof BookingFormData>(key: K, value: BookingFormData[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateBookingForm(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    const message = buildBookingWhatsappMessage(form);
    const waUrl = buildWhatsappUrl(SITE_CONFIG.contact.whatsappNumber, message);
    setSubmittedSummary({ data: { ...form }, message, waUrl });

    // Open WhatsApp safely in a new tab only via direct anchor click or user action;
    // avoid window.open per iframe policy, so we present the immediate summary & launch link.
  };

  const handleReset = () => {
    setSubmittedSummary(null);
    setForm(INITIAL_FORM);
    setErrors({});
  };

  return (
    <section
      id="booking"
      aria-labelledby="booking-heading"
      className="relative bg-[#050507] text-white py-20 sm:py-28 border-b border-white/10"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left copy column */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-5 space-y-6"
          >
            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-cyan-300">
              <span>Booking Now · Get a Quote</span>
            </div>

            <h2
              id="booking-heading"
              className="font-display font-light text-3xl sm:text-5xl tracking-[-0.02em] leading-[1.08] text-white"
            >
              RESERVE YOUR <span className="text-neon-gradient font-normal">SESSION.</span>
            </h2>

            <div className="h-[2px] w-20 bg-neon-gradient rounded-full" />

            <p className="text-sm text-zinc-300 leading-relaxed">
              Tidak ada harga tetap karena setiap konsep mahar dan rute pengambilan gambar Gunung
              Bromo memiliki kebutuhan unik. Kirimkan rincian Anda untuk menerima penawaran khusus
              (<strong className="text-white">Get a Quote</strong>) langsung melalui WhatsApp admin
              ACARAVIA.
            </p>

            <div className="space-y-3 pt-2 text-xs text-zinc-400">
              <div className="flex items-start gap-3">
                <span className="font-mono text-cyan-300 mt-0.5">01</span>
                <span>Pilih layanan: Wedding Mahar, Bromo Landscape, atau Bromo Cinematic.</span>
              </div>
              <div className="flex items-start gap-3">
                <span className="font-mono text-violet-300 mt-0.5">02</span>
                <span>Lengkapi tanggal, lokasi Malang Raya/Bromo, dan kebutuhan visual Anda.</span>
              </div>
              <div className="flex items-start gap-3">
                <span className="font-mono text-fuchsia-300 mt-0.5">03</span>
                <span>Kirim ringkasan pesanan otomatis ke WhatsApp resmi admin.</span>
              </div>
            </div>
          </motion.div>

          {/* Right Form / Summary Column */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, delay: 0.08 }}
            className="lg:col-span-7 bg-[#0c0c11] border border-white/15 p-6 sm:p-8"
          >
            {submittedSummary ? (
              <div className="space-y-6" data-testid="booking-summary">
                <div className="flex items-start gap-3 pb-4 border-b border-white/10">
                  <CheckCircle2 className="w-6 h-6 text-cyan-300 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h3 className="font-display text-xl font-medium text-white">
                      Ringkasan Pesanan Siap Dikirim
                    </h3>
                    <p className="text-xs sm:text-sm text-zinc-400">
                      Klik tombol di bawah untuk membuka WhatsApp dengan pesan pemesanan otomatis
                      yang sudah tersusun rapi.
                    </p>
                  </div>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div className="space-y-0.5">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                      Nama Lengkap
                    </dt>
                    <dd className="text-white">{submittedSummary.data.fullName}</dd>
                  </div>
                  <div className="space-y-0.5">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                      No. WhatsApp
                    </dt>
                    <dd className="text-white tabular-nums">{submittedSummary.data.whatsapp}</dd>
                  </div>
                  <div className="space-y-0.5">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                      Pilihan Layanan
                    </dt>
                    <dd className="text-cyan-300 font-medium">
                      {submittedSummary.data.serviceType}
                    </dd>
                  </div>
                  <div className="space-y-0.5">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                      Tanggal Pemesanan
                    </dt>
                    <dd className="text-white tabular-nums">{submittedSummary.data.eventDate}</dd>
                  </div>
                  <div className="sm:col-span-2 space-y-0.5">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                      Lokasi
                    </dt>
                    <dd className="text-white">{submittedSummary.data.eventLocation}</dd>
                  </div>
                  <div className="sm:col-span-2 space-y-0.5">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                      Detail Kebutuhan
                    </dt>
                    <dd className="text-zinc-200 leading-relaxed">
                      {submittedSummary.data.details}
                    </dd>
                  </div>
                  {submittedSummary.data.notes.trim() && (
                    <div className="sm:col-span-2 space-y-0.5">
                      <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                        Catatan Tambahan
                      </dt>
                      <dd className="text-zinc-300 leading-relaxed">
                        {submittedSummary.data.notes}
                      </dd>
                    </div>
                  )}
                </dl>

                <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-white/10">
                  <a
                    href={submittedSummary.waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="whatsapp-launch-link"
                    className="flex-1 inline-flex items-center justify-center gap-2.5 min-h-[48px] px-6 text-xs font-semibold tracking-[0.14em] uppercase text-white bg-neon-gradient hover:brightness-110 rounded-sm transition-all"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>OPEN WHATSAPP NOW</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 text-xs font-medium uppercase tracking-[0.1em] text-zinc-300 border border-white/20 hover:bg-white/5 rounded-sm cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Ubah Data</span>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <label className="block space-y-2">
                    <span className="text-xs font-medium text-zinc-200">
                      Nama Lengkap <span className="text-cyan-300">*</span>
                    </span>
                    <input
                      type="text"
                      name="fullName"
                      value={form.fullName}
                      onChange={(e) => updateField('fullName', e.target.value)}
                      placeholder="Masukkan nama lengkap Anda"
                      className="w-full min-h-[46px] px-3.5 bg-[#070709] border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-zinc-600 rounded-sm outline-none transition-colors"
                    />
                    {errors.fullName && (
                      <span className="block text-xs text-rose-400">{errors.fullName}</span>
                    )}
                  </label>

                  <label className="block space-y-2">
                    <span className="text-xs font-medium text-zinc-200">
                      Nomor WhatsApp <span className="text-cyan-300">*</span>
                    </span>
                    <input
                      type="tel"
                      name="whatsapp"
                      value={form.whatsapp}
                      onChange={(e) => updateField('whatsapp', e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className="w-full min-h-[46px] px-3.5 bg-[#070709] border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-zinc-600 rounded-sm outline-none transition-colors"
                    />
                    {errors.whatsapp && (
                      <span className="block text-xs text-rose-400">{errors.whatsapp}</span>
                    )}
                  </label>

                  <label className="block space-y-2">
                    <span className="text-xs font-medium text-zinc-200">
                      Pilihan Layanan <span className="text-cyan-300">*</span>
                    </span>
                    <select
                      name="serviceType"
                      value={form.serviceType}
                      onChange={(e) => updateField('serviceType', e.target.value)}
                      className="w-full min-h-[46px] px-3.5 bg-[#070709] border border-white/15 focus:border-cyan-400 text-sm text-white rounded-sm outline-none transition-colors"
                    >
                      {BOOKING_SERVICE_OPTIONS.map((option) => (
                        <option key={option} value={option} className="bg-[#0c0c11]">
                          {option}
                        </option>
                      ))}
                    </select>
                    {errors.serviceType && (
                      <span className="block text-xs text-rose-400">{errors.serviceType}</span>
                    )}
                  </label>

                  <label className="block space-y-2">
                    <span className="text-xs font-medium text-zinc-200">
                      Tanggal Pemesanan <span className="text-cyan-300">*</span>
                    </span>
                    <input
                      type="date"
                      name="eventDate"
                      value={form.eventDate}
                      onChange={(e) => updateField('eventDate', e.target.value)}
                      className="w-full min-h-[46px] px-3.5 bg-[#070709] border border-white/15 focus:border-cyan-400 text-sm text-white rounded-sm outline-none transition-colors [color-scheme:dark]"
                    />
                    {errors.eventDate && (
                      <span className="block text-xs text-rose-400">{errors.eventDate}</span>
                    )}
                  </label>
                </div>

                <label className="block space-y-2">
                  <span className="text-xs font-medium text-zinc-200">
                    Lokasi Pemotretan / Pengambilan Video <span className="text-cyan-300">*</span>
                  </span>
                  <input
                    type="text"
                    name="eventLocation"
                    value={form.eventLocation}
                    onChange={(e) => updateField('eventLocation', e.target.value)}
                    placeholder="Contoh: Klojen Kota Malang / Penanjakan Gunung Bromo"
                    className="w-full min-h-[46px] px-3.5 bg-[#070709] border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-zinc-600 rounded-sm outline-none transition-colors"
                  />
                  {errors.eventLocation && (
                    <span className="block text-xs text-rose-400">{errors.eventLocation}</span>
                  )}
                </label>

                <label className="block space-y-2">
                  <span className="text-xs font-medium text-zinc-200">
                    Detail Kebutuhan <span className="text-cyan-300">*</span>
                  </span>
                  <textarea
                    name="details"
                    rows={3}
                    value={form.details}
                    onChange={(e) => updateField('details', e.target.value)}
                    placeholder="Contoh: Foto mahar uang, cincin & emas batangan / Video sunrise dan panorama savana Bromo..."
                    className="w-full p-3.5 bg-[#070709] border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-zinc-600 rounded-sm outline-none transition-colors resize-y"
                  />
                  {errors.details && (
                    <span className="block text-xs text-rose-400">{errors.details}</span>
                  )}
                </label>

                <label className="block space-y-2">
                  <span className="text-xs font-medium text-zinc-200">Catatan Tambahan</span>
                  <textarea
                    name="notes"
                    rows={2}
                    value={form.notes}
                    onChange={(e) => updateField('notes', e.target.value)}
                    placeholder="Referensi nuansa visual, preferensi waktu, atau informasi akses lokasi..."
                    className="w-full p-3.5 bg-[#070709] border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-zinc-600 rounded-sm outline-none transition-colors resize-y"
                  />
                </label>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2.5 min-h-[50px] px-6 text-xs font-semibold tracking-[0.14em] uppercase text-white bg-neon-gradient hover:brightness-110 rounded-sm transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>SEND BOOKING TO WHATSAPP</span>
                  </button>
                  <p className="text-[11px] text-zinc-500 text-center mt-3">
                    Tanpa biaya tetap di halaman ini — penawaran harga (Get a Quote) disesuaikan
                    dengan lokasi dan kebutuhan produksi Anda.
                  </p>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
