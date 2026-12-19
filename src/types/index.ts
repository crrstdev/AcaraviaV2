export type UserRole = 'customer' | 'talent' | 'admin';

export type BookingStatus =
  | 'pending_payment'
  | 'pending_verification'
  | 'awaiting_talent'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'refunded';

export type PaymentStatus = 'unpaid' | 'dp_paid' | 'paid' | 'pending_verification' | 'refunded' | 'failed';

export type PaymentPlan = 'dp' | 'full';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  avatar_url: string | null;
  talent_id?: number | null;
}

export interface ServiceCategory {
  id: number;
  slug: string;
  name: string;
  description: string;
  starting_price: number;
  icon_name: string;
  sort_order: number;
}

export interface TalentPackage {
  id: number;
  talent_id: number;
  service_id: number | null;
  name: string;
  description: string;
  duration_hours: number;
  price: number;
  deliverables: string;
  is_popular: number;
}

export interface PortfolioItem {
  id: number;
  talent_id: number;
  title: string;
  media_type: 'image' | 'video';
  media_url: string;
  category_name: string;
  client_name: string | null;
  year: number;
}

export interface AvailabilitySlot {
  id: number;
  talent_id: number;
  date: string;
  start_time: string;
  end_time: string;
  status: 'available' | 'booked' | 'blocked';
  note: string | null;
}

export interface TalentReview {
  id: number;
  booking_id: number;
  talent_id: number;
  customer_id: number;
  customer_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface TalentProfile {
  id: number;
  user_id: number;
  name: string;
  email: string;
  avatar_url: string | null;
  display_name: string;
  specialty: string;
  category_id: number;
  category_name: string;
  category_slug: string;
  city: string;
  bio: string;
  experience_years: number;
  hourly_rate: number;
  daily_rate: number;
  rating_avg: number;
  review_count: number;
  is_verified: number;
  verification_status: 'pending' | 'verified' | 'rejected';
  bank_name: string | null;
  bank_account_number: string | null;
  bank_account_holder: string | null;
  packages?: TalentPackage[];
  portfolios?: PortfolioItem[];
  reviews?: TalentReview[];
  availability?: AvailabilitySlot[];
}

export interface EquipmentItem {
  id: number;
  name: string;
  category: string;
  brand: string;
  specs: string;
  daily_rate: number;
  stock_qty: number;
  image_url: string | null;
  is_active: number;
}

export interface BookingItemRecord {
  id: number;
  booking_id: number;
  item_type: 'package' | 'equipment' | 'service';
  reference_id: number;
  title: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface PaymentRecord {
  id: number;
  booking_id: number;
  order_id: string;
  method: 'midtrans' | 'bank_transfer';
  payment_plan: PaymentPlan;
  amount: number;
  status: 'pending' | 'awaiting_verification' | 'verified' | 'rejected' | 'refunded';
  proof_url: string | null;
  bank_sender_name: string | null;
  verified_by: number | null;
  verified_at: string | null;
  created_at: string;
}

export interface InvoiceRecord {
  id: number;
  booking_id: number;
  invoice_number: string;
  issued_at: string;
  due_date: string;
  subtotal: number;
  discount_amount: number;
  platform_fee: number;
  total_amount: number;
  paid_amount: number;
  balance_due: number;
  status: 'unpaid' | 'partial' | 'paid' | 'refunded';
}

export interface BookingRecord {
  id: number;
  booking_code: string;
  customer_id: number;
  customer_name: string;
  customer_email: string;
  talent_id: number;
  talent_name: string;
  talent_city: string;
  category_id: number;
  category_name: string;
  package_id: number | null;
  package_name: string | null;
  job_location: string;
  event_date: string;
  start_time: string;
  duration_hours: number;
  notes: string | null;
  payment_plan: PaymentPlan;
  subtotal: number;
  discount_amount: number;
  platform_fee: number;
  total_amount: number;
  dp_amount: number;
  paid_amount: number;
  commission_rate: number;
  commission_amount: number;
  talent_net_amount: number;
  promo_code: string | null;
  status: BookingStatus;
  payment_status: PaymentStatus;
  deliverable_url: string | null;
  deliverable_notes: string | null;
  created_at: string;
  items?: BookingItemRecord[];
  payments?: PaymentRecord[];
  invoice?: InvoiceRecord | null;
}

export interface PromoCode {
  id: number;
  code: string;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  max_discount: number | null;
  min_order: number;
  usage_limit: number;
  used_count: number;
  is_active: number;
  expires_at: string | null;
}

export interface MessageRecord {
  id: number;
  booking_id: number | null;
  sender_id: number;
  sender_name: string;
  sender_role: UserRole;
  receiver_id: number | null;
  body: string;
  created_at: string;
}

export interface NotificationRecord {
  id: number;
  user_id: number;
  title: string;
  message: string;
  is_read: number;
  created_at: string;
}
