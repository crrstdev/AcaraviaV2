import { type FormEvent, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Clock, ExternalLink, Instagram, Mail, MapPin, MessageCircle, Send } from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig';
import { buildContactWhatsappMessage, buildWhatsappUrl } from '../utils/whatsapp';

export function ContactSection() {
  const prefersReduced = useReducedMotion();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [waLink, setWaLink] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (name.trim().length < 2 || !email.includes('@') || message.trim().length < 5) {
      setError('Mohon lengkapi nama, email valid, dan pesan Anda.');
      return;
    }
    setError('');
    const text = buildContactWhatsappMessage({ name, email, subject, message });
    setWaLink(buildWhatsappUrl(SITE_CONFIG.contact.whatsappNumber, text));
  };

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="relative bg-[#070709] text-white py-20 sm:py-28"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
        <div className="space-y-4 max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">
            Contact Us
          </p>
          <h2
            id="contact-heading"
            className="font-display font-light text-3xl sm:text-5xl tracking-[-0.02em] leading-[1.08] text-white"
          >
            LET&apos;S CREATE SOMETHING{' '}
            <span className="text-neon-gradient font-normal">MEANINGFUL.</span>
          </h2>
          <div className="h-[2px] w-20 bg-neon-gradient rounded-full" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Contact Details */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4"
          >
            <div className="bg-[#0c0c11] border border-white/10 p-5 flex items-start gap-4">
              <MapPin className="w-5 h-5 text-cyan-300 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                  Service Region
                </p>
                <p className="text-sm font-medium text-white">{SITE_CONFIG.contact.companyName}</p>
                <p className="text-xs text-zinc-400">{SITE_CONFIG.contact.address}</p>
              </div>
            </div>

            <div className="bg-[#0c0c11] border border-white/10 p-5 flex items-start gap-4">
              <MessageCircle className="w-5 h-5 text-violet-300 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                  WhatsApp Admin
                </p>
                <a
                  href={`https://wa.me/${SITE_CONFIG.contact.whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-white hover:text-cyan-300 transition-colors tabular-nums"
                >
                  {SITE_CONFIG.contact.whatsappDisplay}
                </a>
                <p className="text-xs text-zinc-400">Konsultasi jadwal &amp; Get a Quote</p>
              </div>
            </div>

            <div className="bg-[#0c0c11] border border-white/10 p-5 flex items-start gap-4">
              <Mail className="w-5 h-5 text-fuchsia-300 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                  Email
                </p>
                <a
                  href={`mailto:${SITE_CONFIG.contact.email}`}
                  className="text-sm font-medium text-white hover:text-cyan-300 transition-colors"
                >
                  {SITE_CONFIG.contact.email}
                </a>
              </div>
            </div>

            <div className="bg-[#0c0c11] border border-white/10 p-5 flex items-start gap-4">
              <Instagram className="w-5 h-5 text-cyan-300 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                  Instagram &amp; TikTok
                </p>
                <div className="flex items-center gap-3 text-sm font-medium text-white">
                  <a
                    href={SITE_CONFIG.contact.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-cyan-300 transition-colors"
                  >
                    {SITE_CONFIG.contact.instagramHandle}
                  </a>
                </div>
              </div>
            </div>

            <div className="bg-[#0c0c11] border border-white/10 p-5 flex items-start gap-4">
              <Clock className="w-5 h-5 text-violet-300 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                  Operational Hours
                </p>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  {SITE_CONFIG.contact.hours}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Inquiry Form */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: 0.08 }}
            className="lg:col-span-7 bg-[#0c0c11] border border-white/12 p-6 sm:p-8 flex flex-col justify-between gap-6"
          >
            <div className="space-y-2">
              <h3 className="font-display text-2xl font-light text-white">Send an Inquiry</h3>
              <p className="text-xs sm:text-sm text-zinc-400">
                Punya pertanyaan mengenai jadwal foto mahar di Malang Raya atau ketentuan akses
                pengambilan video Gunung Bromo?
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-zinc-300">Nama *</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nama lengkap"
                    className="w-full min-h-[46px] px-3.5 bg-[#070709] border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-zinc-600 rounded-sm outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-zinc-300">Email *</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="anda@email.com"
                    className="w-full min-h-[46px] px-3.5 bg-[#070709] border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-zinc-600 rounded-sm outline-none"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-zinc-300">Topik</span>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Contoh: Jadwal foto mahar / Biaya perjalanan luar Malang Raya"
                  className="w-full min-h-[46px] px-3.5 bg-[#070709] border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-zinc-600 rounded-sm outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-zinc-300">Pesan *</span>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tuliskan pertanyaan Anda..."
                  className="w-full p-3.5 bg-[#070709] border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-zinc-600 rounded-sm outline-none resize-y"
                />
              </label>

              {error && <p className="text-xs text-rose-400">{error}</p>}

              {waLink ? (
                <div className="bg-white/[0.04] border border-cyan-400/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-zinc-200">
                    Pesan siap diteruskan ke WhatsApp admin ACARAVIA.
                  </p>
                  <a
                    href={waLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 text-xs font-semibold uppercase tracking-[0.12em] text-white bg-neon-gradient rounded-sm shrink-0"
                  >
                    <span>Kirim via WhatsApp</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              ) : (
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-white bg-white/5 hover:bg-white/10 border border-white/25 hover:border-cyan-400/70 rounded-sm transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4 text-cyan-300" />
                  <span>Contact ACARAVIA</span>
                </button>
              )}
            </form>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
