import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBookingWhatsappMessage,
  buildWhatsappUrl,
  sanitizeWhatsappNumber,
  validateBookingForm,
} from './whatsapp';
import { resolveVideoSource } from './filters';
import {
  BOOKING_SERVICE_OPTIONS,
  PRIMARY_SERVICES,
  SERVICE_REGION_GROUPS,
} from '../config/siteConfig';

test('sanitizeWhatsappNumber converts local 08 prefix to Indonesian 62 format', () => {
  assert.equal(sanitizeWhatsappNumber('0812-3456-7890'), '6281234567890');
  assert.equal(sanitizeWhatsappNumber('+62 812 9999 0000'), '6281299990000');
});

test('validateBookingForm catches missing fields and accepts complete mahar/bromo request', () => {
  const invalid = validateBookingForm({
    fullName: 'A',
    whatsapp: '123',
    serviceType: '',
    eventDate: '',
    eventLocation: '',
    details: '',
    notes: '',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.fullName);
  assert.ok(invalid.errors.whatsapp);
  assert.ok(invalid.errors.serviceType);
  assert.ok(invalid.errors.eventDate);
  assert.ok(invalid.errors.eventLocation);
  assert.ok(invalid.errors.details);

  const valid = validateBookingForm({
    fullName: 'Nadia Kartika',
    whatsapp: '081234567890',
    serviceType: 'Wedding Mahar Photography',
    eventDate: '2027-03-14',
    eventLocation: 'Klojen, Kota Malang',
    details: 'Mahar uang dalam shadowbox kaca dan cincin pernikahan',
    notes: 'Ingin nuansa dark luxury',
  });
  assert.equal(valid.valid, true);
  assert.equal(Object.keys(valid.errors).length, 0);
});

test('buildBookingWhatsappMessage and URL encode all submitted details cleanly', () => {
  const msg = buildBookingWhatsappMessage({
    fullName: 'Bima Prakoso',
    whatsapp: '081234567899',
    serviceType: 'Bromo Cinematic Videography',
    eventDate: '2027-05-02',
    eventLocation: 'Penanjakan & Lautan Pasir Bromo',
    details: 'Video sunrise dan aerial kaldera',
    notes: 'Berangkat dari Tumpang',
  });
  assert.match(msg, /Bima Prakoso/);
  assert.match(msg, /Bromo Cinematic Videography/);
  assert.match(msg, /Penanjakan & Lautan Pasir Bromo/);
  assert.match(msg, /Berangkat dari Tumpang/);

  const url = buildWhatsappUrl('0812-3456-7890', msg);
  assert.ok(url.startsWith('https://wa.me/6281234567890?text='));
  assert.ok(url.includes(encodeURIComponent('Bima Prakoso')));
});

test('resolveVideoSource distinguishes YouTube, MP4, and unconfigured URLs', () => {
  assert.deepEqual(resolveVideoSource(''), { type: 'none', embedUrl: '' });
  const yt = resolveVideoSource('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(yt.type, 'youtube');
  assert.match(yt.embedUrl, /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);

  const shortYt = resolveVideoSource('https://youtu.be/abc123XYZ');
  assert.equal(shortYt.type, 'youtube');
  assert.match(shortYt.embedUrl, /abc123XYZ/);

  const mp4 = resolveVideoSource('https://cdn.acaravia.com/bromo-sunrise.mp4');
  assert.equal(mp4.type, 'mp4');
  assert.equal(mp4.embedUrl, 'https://cdn.acaravia.com/bromo-sunrise.mp4');
});

test('catalog strictly preserves only two primary service categories and three Malang Raya areas', () => {
  assert.equal(PRIMARY_SERVICES.length, 2);
  assert.equal(BOOKING_SERVICE_OPTIONS.length, 3);
  assert.equal(SERVICE_REGION_GROUPS.length, 3);
  assert.deepEqual(
    SERVICE_REGION_GROUPS.map((g) => g.name),
    ['KOTA MALANG', 'KOTA BATU', 'KABUPATEN MALANG'],
  );
});
