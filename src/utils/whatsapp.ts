export interface BookingFormData {
  fullName: string;
  whatsapp: string;
  serviceType: string;
  eventDate: string;
  eventLocation: string;
  details: string;
  notes: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof BookingFormData, string>>;
}

export function sanitizeWhatsappNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

export function validateBookingForm(data: BookingFormData): ValidationResult {
  const errors: Partial<Record<keyof BookingFormData, string>> = {};

  if (data.fullName.trim().length < 2) {
    errors.fullName = 'Nama lengkap wajib diisi minimal 2 karakter.';
  }

  const cleanPhone = sanitizeWhatsappNumber(data.whatsapp);
  if (cleanPhone.length < 9 || cleanPhone.length > 15) {
    errors.whatsapp = 'Masukkan nomor WhatsApp yang valid.';
  }

  if (!data.serviceType.trim()) {
    errors.serviceType = 'Pilih salah satu layanan ACARAVIA.';
  }

  if (!data.eventDate.trim()) {
    errors.eventDate = 'Pilih tanggal pemesanan.';
  }

  if (!data.eventLocation.trim()) {
    errors.eventLocation = 'Isi lokasi pemotretan atau pengambilan video.';
  }

  if (!data.details.trim()) {
    errors.details = 'Tuliskan detail kebutuhan Anda secara singkat.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function buildBookingWhatsappMessage(data: BookingFormData): string {
  const lines = [
    'Halo Admin ACARAVIA, saya ingin melakukan pemesanan (Get a Quote) dengan detail berikut:',
    '',
    `Nama Lengkap: ${data.fullName.trim()}`,
    `No. WhatsApp: ${data.whatsapp.trim()}`,
    `Pilihan Layanan: ${data.serviceType.trim()}`,
    `Tanggal Pemesanan: ${data.eventDate.trim()}`,
    `Lokasi: ${data.eventLocation.trim()}`,
    `Detail Kebutuhan: ${data.details.trim()}`,
  ];

  if (data.notes.trim()) {
    lines.push(`Catatan Tambahan: ${data.notes.trim()}`);
  }

  lines.push('', 'Mohon informasi ketersediaan jadwal serta penawaran harganya. Terima kasih.');
  return lines.join('\n');
}

export function buildWhatsappUrl(targetPhone: string, message: string): string {
  const clean = sanitizeWhatsappNumber(targetPhone);
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

export function buildContactWhatsappMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): string {
  return [
    'Halo Admin ACARAVIA, saya ingin berkonsultasi:',
    '',
    `Nama: ${input.name.trim()}`,
    `Email: ${input.email.trim()}`,
    `Topik: ${input.subject.trim() || 'Pertanyaan Umum'}`,
    `Pesan: ${input.message.trim()}`,
  ].join('\n');
}
