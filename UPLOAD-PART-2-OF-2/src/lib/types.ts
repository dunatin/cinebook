export type UserRole =
  | "customer"
  | "super_admin"
  | "theatre_manager"
  | "verification_staff";

export type MovieStatus = "now_showing" | "coming_soon" | "ended";
export type SeatCategory = "regular" | "premium" | "recliner" | "accessible" | "blocked";
export type BookingStatus = "pending" | "confirmed" | "cancelled" | "expired" | "refunded";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded" | "partial_refund";

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  phoneVerified: boolean;
  whatsappConsent: boolean;
  avatarUrl?: string;
  role: UserRole;
  preferredCityId: string;
  assignedCinemaIds: string[];
  isActive: boolean;
  passwordHash?: string;
  createdAt: string;
}

export type PublicUser = Omit<User, "passwordHash">;

export interface City {
  id: string;
  name: string;
  slug: string;
  state: string;
  isPopular: boolean;
  isActive: boolean;
  latitude: number;
  longitude: number;
  displayOrder: number;
}

export interface CastMember {
  name: string;
  role: string;
}

export interface Movie {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  posterUrl: string;
  bannerUrl: string;
  description: string;
  trailerUrl: string;
  director: string;
  cast: CastMember[];
  genres: string[];
  languages: string[];
  formats: string[];
  durationMinutes: number;
  releaseDate: string;
  certification: string;
  rating: number;
  status: MovieStatus;
  isFeatured: boolean;
  isTrending: boolean;
  isRecommended: boolean;
  isDemoListing: boolean;
  createdAt: string;
}

export interface Cinema {
  id: string;
  slug: string;
  name: string;
  cityId: string;
  address: string;
  landmark?: string;
  state: string;
  latitude: number;
  longitude: number;
  contactPhone: string;
  contactEmail: string;
  imageUrl: string;
  facilities: string[];
  popularityScore: number;
  isDemoVenue: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface SeatRowConfig {
  row: string;
  category: SeatCategory;
  leftSeats: number;
  centerSeats: number;
  rightSeats: number;
  accessibleSeats?: string[];
  blockedSeats?: string[];
}

export interface Screen {
  id: string;
  cinemaId: string;
  name: string;
  format: string;
  turnaroundMinutes: number;
  rows: SeatRowConfig[];
  totalSeats: number;
  isActive: boolean;
}

export interface Showtime {
  id: string;
  movieId: string;
  cinemaId: string;
  screenId: string;
  language: string;
  format: string;
  startsAt: string;
  endsAt: string;
  priceRegular: number;
  pricePremium: number;
  priceRecliner: number;
  isActive: boolean;
}

export interface SeatLock {
  id: string;
  showtimeId: string;
  seatCode: string;
  userId?: string;
  sessionKey: string;
  expiresAt: string;
}

export interface BookedSeat {
  id: string;
  showtimeId: string;
  bookingId: string;
  seatCode: string;
  price: number;
  status: "pending" | "confirmed";
}

export interface FoodItem {
  id: string;
  cinemaId: string | null; // null = available everywhere
  name: string;
  category: "Popcorn" | "Snacks" | "Beverages" | "Combos";
  description: string;
  price: number;
  isVeg: boolean;
  isAvailable: boolean;
  accentColor: string;
}

export interface Coupon {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  minBookingAmount: number;
  maxDiscount?: number;
  cityIds: string[]; // empty = all cities
  userId?: string;
  usageLimit: number;
  usedCount: number;
  expiresAt: string;
  isActive: boolean;
}

export interface BookingFoodSelection {
  foodId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface BookingSeatDetail {
  code: string;
  category: SeatCategory;
  price: number;
}

export interface Booking {
  id: string;
  bookingCode: string;
  userId?: string;
  showtimeId: string;
  cityId: string;
  cinemaId: string;
  movieId: string;
  screenId: string;
  seatCodes: string[];
  seatDetails: BookingSeatDetail[];
  foodItems: BookingFoodSelection[];
  ticketAmount: number;
  foodAmount: number;
  convenienceFee: number;
  taxAmount: number;
  discountAmount: number;
  finalAmount: number;
  couponCode?: string;
  paymentStatus: PaymentStatus;
  bookingStatus: BookingStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  verificationToken: string;
  checkedInAt?: string;
  checkedInBy?: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  whatsappOptIn: boolean;
  lockExpiresAt?: string;
  cancelledAt?: string;
  refundAmount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationLog {
  id: string;
  bookingId?: string;
  userId?: string;
  channel: "email" | "whatsapp";
  recipient: string;
  subject?: string;
  messagePreview: string;
  status: "queued" | "sent" | "delivered" | "failed" | "mocked";
  providerMessageId?: string;
  errorMessage?: string;
  attempts: number;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  movieId: string;
  userId: string;
  userName: string;
  rating: number;
  title: string;
  comment: string;
  isApproved: boolean;
  isVerifiedBooking: boolean;
  createdAt: string;
}

export interface EventItem {
  id: string;
  slug: string;
  title: string;
  category: "Music" | "Comedy" | "Theatre" | "Festivals" | "Special Screenings";
  cityId: string;
  venue: string;
  address: string;
  description: string;
  imageUrl: string;
  eventDate: string;
  price: number;
  totalTickets: number;
  soldTickets: number;
  isActive: boolean;
}

export interface EventBooking {
  id: string;
  bookingCode: string;
  eventId: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  quantity: number;
  totalAmount: number;
  verificationToken: string;
  status: "confirmed" | "cancelled";
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketCode: string;
  userId?: string;
  category: "general" | "booking" | "payment" | "cancellation" | "refund";
  bookingCode?: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "open" | "in_progress" | "resolved" | "closed";
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserFavorite {
  id: string;
  userId: string;
  itemType: "movie" | "cinema";
  itemId: string;
  createdAt: string;
}

export interface SiteSettings {
  brandName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  convenienceFeePercent: number;
  gstPercent: number;
  seatLockSeconds: number;
  maxSeatsPerBooking: number;
  cancellationWindowHours: number;
  cancellationRefundPercent: number;
  heroNotice: string;
}

export interface PaymentWebhookEvent {
  eventId: string;
  eventType: string;
  processedAt: string;
}

export interface DatabaseSchema {
  users: User[];
  cities: City[];
  movies: Movie[];
  cinemas: Cinema[];
  screens: Screen[];
  showtimes: Showtime[];
  seatLocks: SeatLock[];
  bookedSeats: BookedSeat[];
  foodItems: FoodItem[];
  coupons: Coupon[];
  bookings: Booking[];
  notifications: NotificationLog[];
  reviews: Review[];
  events: EventItem[];
  eventBookings: EventBooking[];
  supportTickets: SupportTicket[];
  favorites: UserFavorite[];
  webhookEvents: PaymentWebhookEvent[];
  settings: SiteSettings;
}
