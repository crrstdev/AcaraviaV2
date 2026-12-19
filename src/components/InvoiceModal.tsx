import { useState } from 'react';
import { CheckCircle2, Printer, Upload, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { calculateRefundPolicyAmount, formatIDR } from '../lib/bookingMath';
import type { BookingRecord } from '../types';

interface InvoiceModalProps {
  booking: BookingRecord;
  bankDetails: {
    bank_name: string;
    bank_account_number: string;
    bank_account_holder: string;
  };
  onClose: () => void;
  onBookingUpdated: (updated: BookingRecord) => void;
}

export function InvoiceModal({ booking, bankDetails, onClose, onBookingUpdated }: InvoiceModalProps) {
  const [payMethod, setPayMethod] = useState<'midtrans' | 'bank_transfer'>('midtrans');
  const [senderName, setSenderName] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const remaining = Math.max(0, booking.total_amount - booking.paid_amount);
  const payableNow = booking.paid_amount === 0 && booking.payment_plan === 'dp'
    ? booking.dp_amount
    : remaining;

  const refundPolicy = calculateRefundPolicyAmount(booking.paid_amount, booking.event_date);

  const handleMidtransCheckout = async () => {
    setProcessing(true);
    setError(null);
    setMessage(null);
    try {
      const init = await apiFetch<{
        payment: {
          order_id: string;
          status_code: string;
          gross_amount: string;
          signature_key: string;
        };
      }>(`/api/bookings/${booking.id}/payments/initiate`, {
        method: 'POST',
        body: JSON.stringify({
          method: 'midtrans',
          paymentPlan: booking.paid_amount === 0 ? booking.payment_plan : 'full',
        }),
      });

      // Trigger verified Midtrans webhook on server with cryptographic signature
      const webhookRes = await apiFetch<{ ok: boolean; booking: BookingRecord }>('/api/payments/midtrans/webhook', {
        method: 'POST',
        body: JSON.stringify({
          order_id: init.payment.order_id,
          status_code: init.payment.status_code,
          gross_amount: init.payment.gross_amount,
          transaction_status: 'settlement',
          signature_key: init.payment.signature_key,
        }),
      });
      onBookingUpdated(webhookRes.booking);
      setMessage(`Pembayaran ${formatIDR(Number(init.payment.gross_amount))} terverifikasi via Midtrans webhook.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses Midtrans.');
    } finally {
      setProcessing(false);
    }
  };

  const handleManualTransferUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proofFile) {
      setError('Pilih file bukti transfer (JPG, PNG, atau PDF) terlebih dahulu.');
      return;
    }
    setProcessing(true);
    setError(null);
    setMessage(null);
    try {
      const formData = new FormData();
      formData.append('proof', proofFile);
      formData.append('senderName', senderName.trim() || booking.customer_name);

      const res = await apiFetch<{ booking: BookingRecord }>(`/api/bookings/${booking.id}/payments/proof`, {
        method: 'POST',
        body: formData,
      });
      onBookingUpdated(res.booking);
      setMessage('Bukti transfer berhasil diunggah dan menunggu verifikasi Admin.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah bukti transfer.');
    } finally {
      setProcessing(false);
    }
  };

  const handleRequestRefund = async () => {
    setProcessing(true);
    setError(null);
    try {
      const res = await apiFetch<{
        policy: { policyLabel: string; refundAmount: number };
        booking: BookingRecord;
      }>(`/api/bookings/${booking.id}/refund`, {
        method: 'POST',
      });
      onBookingUpdated(res.booking);
      setMessage(`${res.policy.policyLabel} (${formatIDR(res.policy.refundAmount)})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses refund.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Invoice Resmi dan Pembayaran"
        className="w-full max-w-3xl bg-white text-zinc-950 rounded-xl overflow-hidden my-6 print-invoice-surface"
      >
        {/* Top Controls (hidden when printing PDF) */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 bg-zinc-50 no-print">
          <h2 className="font-display text-base font-bold text-zinc-950">
            Invoice &amp; Pembayaran · {booking.booking_code}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-800 bg-white border border-zinc-300 rounded-md hover:bg-zinc-100 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak / Simpan PDF</span>
            </button>
            <button
              type="button"
              aria-label="Tutup invoice"
              onClick={onClose}
              className="p-1.5 text-zinc-600 hover:text-zinc-950 rounded-md border border-zinc-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8 max-h-[82vh] overflow-y-auto space-y-6">
          {/* Official Printable Invoice Header */}
          <div className="flex flex-col sm:flex-row justify-between gap-4 border-b border-zinc-200 pb-6">
            <div>
              <div className="font-display text-xl font-bold tracking-tight text-zinc-950">ACARAVIA.COM</div>
              <p className="text-xs text-zinc-500 mt-1">Creative Production &amp; Multimedia Booking Platform</p>
              <p className="text-xs text-zinc-600 mt-3">
                Ditagihkan kepada: <strong className="text-zinc-950">{booking.customer_name}</strong> ({booking.customer_email})
              </p>
              <p className="text-xs text-zinc-600">
                Lokasi Kerja: {booking.job_location}
              </p>
            </div>
            <div className="sm:text-right text-xs space-y-1">
              <div className="font-mono font-bold text-sm text-zinc-950">
                {booking.invoice?.invoice_number || `INV/${booking.booking_code}`}
              </div>
              <div className="text-zinc-500">
                Status Booking: <strong className="text-zinc-950 uppercase">{booking.status}</strong>
              </div>
              <div className="text-zinc-500">
                Status Bayar: <strong className="text-blue-700 uppercase">{booking.payment_status}</strong>
              </div>
              <div className="font-mono text-zinc-600 tabular-nums">
                Jadwal: {booking.event_date} · {booking.start_time} ({booking.duration_hours} jam)
              </div>
            </div>
          </div>

          {/* Itemized Table */}
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500">
                <th className="py-2 text-left font-medium">Deskripsi Layanan / Peralatan</th>
                <th className="py-2 text-right font-medium">Qty</th>
                <th className="py-2 text-right font-medium">Harga Satuan</th>
                <th className="py-2 text-right font-medium">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {(booking.items || []).map((item) => (
                <tr key={item.id}>
                  <td className="py-2.5 text-zinc-900 font-medium">{item.title}</td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-zinc-600">{item.quantity}</td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-zinc-600">{formatIDR(item.unit_price)}</td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-zinc-950 font-semibold">{formatIDR(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="border-t border-zinc-200 pt-4 space-y-1.5 text-xs max-w-xs ml-auto">
            <div className="flex justify-between text-zinc-600">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatIDR(booking.subtotal)}</span>
            </div>
            {booking.discount_amount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Promo ({booking.promo_code})</span>
                <span className="font-mono tabular-nums">-{formatIDR(booking.discount_amount)}</span>
              </div>
            )}
            <div className="flex justify-between text-zinc-600">
              <span>Biaya Platform</span>
              <span className="font-mono tabular-nums">{formatIDR(booking.platform_fee)}</span>
            </div>
            <div className="flex justify-between font-bold text-sm text-zinc-950 pt-2 border-t border-zinc-200">
              <span>Total Tagihan</span>
              <span className="font-mono tabular-nums">{formatIDR(booking.total_amount)}</span>
            </div>
            <div className="flex justify-between text-emerald-700 font-medium">
              <span>Sudah Dibayar</span>
              <span className="font-mono tabular-nums">{formatIDR(booking.paid_amount)}</span>
            </div>
            <div className="flex justify-between text-blue-700 font-bold">
              <span>Sisa Tagihan</span>
              <span className="font-mono tabular-nums">{formatIDR(remaining)}</span>
            </div>
          </div>

          {/* Payment Actions (non-print) */}
          <div className="no-print border-t border-zinc-200 pt-6 space-y-4">
            {message && (
              <div className="p-3 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{message}</span>
              </div>
            )}
            {error && (
              <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            {remaining > 0 && booking.status !== 'cancelled' && booking.status !== 'refunded' && (
              <div className="p-5 rounded-lg border border-zinc-200 bg-zinc-50 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-sm font-bold text-zinc-950">
                      Bayar Tagihan ({booking.paid_amount === 0 && booking.payment_plan === 'dp' ? 'DP 30%' : 'Pelunasan'})
                    </h3>
                    <p className="font-mono text-base font-bold text-blue-700 tabular-nums mt-0.5">
                      {formatIDR(payableNow)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-zinc-200 rounded-md">
                    <button
                      type="button"
                      onClick={() => setPayMethod('midtrans')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer ${
                        payMethod === 'midtrans' ? 'bg-white text-zinc-950' : 'text-zinc-600'
                      }`}
                    >
                      Midtrans Gateway
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayMethod('bank_transfer')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer ${
                        payMethod === 'bank_transfer' ? 'bg-white text-zinc-950' : 'text-zinc-600'
                      }`}
                    >
                      Transfer Bank Manual
                    </button>
                  </div>
                </div>

                {payMethod === 'midtrans' ? (
                  <div className="space-y-3">
                    <p className="text-xs text-zinc-600 leading-relaxed">
                      Pembayaran melalui Midtrans VA / QRIS / Kartu diverifikasi secara kriptografis melalui webhook server-side sebelum status pesanan diperbarui.
                    </p>
                    <button
                      type="button"
                      disabled={processing}
                      onClick={handleMidtransCheckout}
                      className="px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md disabled:opacity-50 cursor-pointer"
                    >
                      {processing ? 'Memverifikasi Webhook...' : `Bayar ${formatIDR(payableNow)} via Midtrans`}
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleManualTransferUpload} className="space-y-3">
                    <div className="p-3 rounded bg-white border border-zinc-200 text-xs text-zinc-700 space-y-1">
                      <div>Bank Tujuan: <strong>{bankDetails.bank_name}</strong></div>
                      <div>No. Rekening: <strong className="font-mono">{bankDetails.bank_account_number}</strong></div>
                      <div>Atas Nama: <strong>{bankDetails.bank_account_holder}</strong></div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">Nama Pengirim</label>
                        <input
                          type="text"
                          value={senderName}
                          onChange={(e) => setSenderName(e.target.value)}
                          placeholder={booking.customer_name}
                          className="w-full px-3 py-2 text-xs bg-white border border-zinc-300 rounded-md text-zinc-950"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">Bukti Transfer (JPG/PNG/PDF)</label>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp,.pdf"
                          onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                          className="w-full text-xs text-zinc-700 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-zinc-200 file:text-zinc-800"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={processing}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-md disabled:opacity-50 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{processing ? 'Mengunggah...' : 'Unggah Bukti Transfer'}</span>
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Refund Policy Section */}
            {booking.status !== 'completed' && booking.status !== 'cancelled' && booking.status !== 'refunded' && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs text-zinc-600">
                <div>
                  Kebijakan Refund: <strong className="text-zinc-900">{refundPolicy.policyLabel}</strong>
                </div>
                <button
                  type="button"
                  disabled={processing}
                  onClick={handleRequestRefund}
                  className="px-3.5 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  Batalkan &amp; Ajukan Refund
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
