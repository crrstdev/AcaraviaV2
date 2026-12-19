export interface PricingInput {
  baseRate: number;
  durationHours: number;
  packagePrice?: number | null;
  packageDurationHours?: number | null;
  equipmentItems: Array<{ dailyRate: number; quantity: number }>;
  platformFeeRate: number;
  commissionRate: number;
  dpPercent: number;
  promo?: {
    discountType: 'percent' | 'fixed';
    discountValue: number;
    maxDiscount?: number | null;
    minOrder: number;
  } | null;
}

export interface PricingBreakdown {
  serviceSubtotal: number;
  overtimeHours: number;
  overtimeAmount: number;
  equipmentSubtotal: number;
  subtotal: number;
  discountAmount: number;
  platformFee: number;
  totalAmount: number;
  dpAmount: number;
  remainingBalance: number;
  commissionAmount: number;
  talentNetAmount: number;
}

export interface TimeSlot {
  date: string;
  startTime: string;
  durationHours: number;
}

export function timeToMinutes(hhmm: string): number {
  const parts = hhmm.split(':');
  if (parts.length !== 2) {
    throw new Error(`Invalid time format: ${hhmm}`);
  }
  const hours = Number(parts[0]);
  const mins = Number(parts[1]);
  if (!Number.isFinite(hours) || !Number.isFinite(mins) || hours < 0 || hours > 23 || mins < 0 || mins > 59) {
    throw new Error(`Invalid time value: ${hhmm}`);
  }
  return hours * 60 + mins;
}

export function slotsOverlap(a: TimeSlot, b: TimeSlot): boolean {
  if (a.date !== b.date) return false;
  const aStart = timeToMinutes(a.startTime);
  const aEnd = aStart + Math.max(1, a.durationHours) * 60;
  const bStart = timeToMinutes(b.startTime);
  const bEnd = bStart + Math.max(1, b.durationHours) * 60;
  return aStart < bEnd && bStart < aEnd;
}

export function calculateBookingPricing(input: PricingInput): PricingBreakdown {
  const durationHours = Math.max(1, Math.round(input.durationHours));
  let serviceSubtotal = 0;
  let overtimeHours = 0;
  let overtimeAmount = 0;

  if (input.packagePrice && input.packagePrice > 0) {
    serviceSubtotal = Math.round(input.packagePrice);
    const includedHours = Math.max(1, input.packageDurationHours || durationHours);
    if (durationHours > includedHours) {
      overtimeHours = durationHours - includedHours;
      overtimeAmount = Math.round(overtimeHours * Math.max(0, input.baseRate));
    }
  } else {
    serviceSubtotal = Math.round(Math.max(0, input.baseRate) * durationHours);
  }

  const equipmentDays = Math.max(1, Math.ceil(durationHours / 12));
  const equipmentSubtotal = input.equipmentItems.reduce((sum, item) => {
    const qty = Math.max(0, Math.round(item.quantity));
    return sum + Math.round(Math.max(0, item.dailyRate) * qty * equipmentDays);
  }, 0);

  const subtotal = serviceSubtotal + overtimeAmount + equipmentSubtotal;

  let discountAmount = 0;
  if (input.promo && subtotal >= input.promo.minOrder) {
    if (input.promo.discountType === 'percent') {
      const raw = Math.round((subtotal * input.promo.discountValue) / 100);
      discountAmount = input.promo.maxDiscount ? Math.min(raw, input.promo.maxDiscount) : raw;
    } else {
      discountAmount = Math.min(subtotal, Math.round(input.promo.discountValue));
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const platformFee = Math.round(discountedSubtotal * input.platformFeeRate);
  const totalAmount = discountedSubtotal + platformFee;
  const dpAmount = Math.round((totalAmount * input.dpPercent) / 100);
  const remainingBalance = Math.max(0, totalAmount - dpAmount);

  const commissionAmount = Math.round(discountedSubtotal * input.commissionRate);
  const talentNetAmount = Math.max(0, discountedSubtotal - commissionAmount);

  return {
    serviceSubtotal,
    overtimeHours,
    overtimeAmount,
    equipmentSubtotal,
    subtotal,
    discountAmount,
    platformFee,
    totalAmount,
    dpAmount,
    remainingBalance,
    commissionAmount,
    talentNetAmount,
  };
}

export function calculateRefundPolicyAmount(
  paidAmount: number,
  eventDateIso: string,
  nowDate: Date = new Date()
): { refundAmount: number; refundPercent: number; policyLabel: string } {
  if (paidAmount <= 0) {
    return { refundAmount: 0, refundPercent: 0, policyLabel: 'Belum ada pembayaran masuk' };
  }
  const eventMs = new Date(`${eventDateIso}T00:00:00`).getTime();
  const todayStart = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate()).getTime();
  const daysRemaining = Math.ceil((eventMs - todayStart) / (1000 * 60 * 60 * 24));

  if (daysRemaining >= 7) {
    return {
      refundAmount: paidAmount,
      refundPercent: 100,
      policyLabel: 'Pembatalan H-7 atau lebih: Refund penuh 100%',
    };
  }
  if (daysRemaining >= 3) {
    return {
      refundAmount: Math.round(paidAmount * 0.5),
      refundPercent: 50,
      policyLabel: 'Pembatalan H-3 s/d H-6: Refund 50% sesuai kebijakan',
    };
  }
  return {
    refundAmount: 0,
    refundPercent: 0,
    policyLabel: 'Pembatalan kurang dari H-3: Dana tidak dapat direfund',
  };
}

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount || 0));
}
