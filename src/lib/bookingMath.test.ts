import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBookingPricing,
  calculateRefundPolicyAmount,
  slotsOverlap,
} from './bookingMath';

test('calculates hourly booking with equipment and promo discount accurately', () => {
  const result = calculateBookingPricing({
    baseRate: 400_000,
    durationHours: 5,
    equipmentItems: [{ dailyRate: 750_000, quantity: 1 }],
    platformFeeRate: 0.05,
    commissionRate: 0.12,
    dpPercent: 30,
    promo: {
      discountType: 'percent',
      discountValue: 10,
      maxDiscount: 500_000,
      minOrder: 1_000_000,
    },
  });

  // 5h * 400k = 2,000,000 + 750,000 = 2,750,000
  assert.equal(result.subtotal, 2_750_000);
  assert.equal(result.discountAmount, 275_000);
  // discounted = 2,475,000; 5% fee = 123,750; total = 2,598,750
  assert.equal(result.platformFee, 123_750);
  assert.equal(result.totalAmount, 2_598_750);
  assert.equal(result.dpAmount, 779_625);
  assert.equal(result.commissionAmount, 297_000);
  assert.equal(result.talentNetAmount, 2_178_000);
});

test('calculates package booking with overtime hours correctly', () => {
  const result = calculateBookingPricing({
    baseRate: 350_000,
    durationHours: 10,
    packagePrice: 4_500_000,
    packageDurationHours: 8,
    equipmentItems: [],
    platformFeeRate: 0.05,
    commissionRate: 0.12,
    dpPercent: 50,
  });

  assert.equal(result.serviceSubtotal, 4_500_000);
  assert.equal(result.overtimeHours, 2);
  assert.equal(result.overtimeAmount, 700_000);
  assert.equal(result.subtotal, 5_200_000);
  assert.equal(result.dpAmount, Math.round(result.totalAmount * 0.5));
});

test('detects overlapping schedule slots and allows adjacent non-overlapping slots', () => {
  const existing = { date: '2026-12-25', startTime: '09:00', durationHours: 4 }; // 09:00 - 13:00

  assert.equal(
    slotsOverlap(existing, { date: '2026-12-25', startTime: '11:00', durationHours: 3 }),
    true
  );
  assert.equal(
    slotsOverlap(existing, { date: '2026-12-25', startTime: '13:00', durationHours: 3 }),
    false
  );
  assert.equal(
    slotsOverlap(existing, { date: '2026-12-26', startTime: '10:00', durationHours: 3 }),
    false
  );
});

test('enforces tiered refund policy based on days before event', () => {
  const now = new Date('2026-12-16T10:00:00');
  const full = calculateRefundPolicyAmount(1_000_000, '2026-12-25', now);
  const half = calculateRefundPolicyAmount(1_000_000, '2026-12-20', now);
  const none = calculateRefundPolicyAmount(1_000_000, '2026-12-17', now);

  assert.equal(full.refundPercent, 100);
  assert.equal(full.refundAmount, 1_000_000);
  assert.equal(half.refundPercent, 50);
  assert.equal(half.refundAmount, 500_000);
  assert.equal(none.refundPercent, 0);
  assert.equal(none.refundAmount, 0);
});
