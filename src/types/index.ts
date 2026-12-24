export type Lang = 'ar' | 'en';
export type Theme = 'dark' | 'light';
export type UserRole = 'client' | 'admin' | 'manager';
export type PortalName = 'client' | 'manager' | 'admin';

export type OrderStatus =
  | 'pending'
  | 'reviewing'
  | 'in_production'
  | 'quality_check'
  | 'ready'
  | 'shipped'
  | 'completed'
  | 'cancelled';

export type PaymentMethod = 'instapay' | 'vodafone_cash' | 'cash_on_pickup';
export type PaymentType = 'deposit' | 'full';
export type PaymentStatus = 'unpaid' | 'deposit_paid' | 'paid' | 'refunded';
export type DeliveryMethod = 'pickup' | 'shipping';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  university?: string;
  role: UserRole;
  createdAt: string;
}

export interface Course {
  id: string;
  titleAr: string;
  titleEn: string;
  category: 'electronics' | 'ugv' | 'arduino' | 'robotics' | 'ai';
  levelAr: string;
  levelEn: string;
  durationHours: number;
  sessionsCount: number;
  price: number;
  originalPrice?: number;
  descriptionAr: string;
  descriptionEn: string;
  syllabusAr: string[];
  syllabusEn: string[];
  imageUrl?: string;
  isActive: boolean;
  isFeatured: boolean;
  seatsAvailable: number;
}

export interface Material3D {
  id: string;
  name: string;
  nameAr: string;
  densityGCm3: number;
  pricePerGram: number;
  colors: string[];
  descriptionAr: string;
  descriptionEn: string;
  isActive: boolean;
  sortOrder: number;
}

export interface MaterialLaser {
  id: string;
  nameAr: string;
  nameEn: string;
  category: 'wood' | 'acrylic' | 'other';
  thicknessMm: number;
  pricePerMinute: number;
  materialCostPerCm2: number;
  cutSpeedMmPerMin: number;
  engravePricePerCm2: number;
  isActive: boolean;
  sortOrder: number;
}

export interface PricingSettings {
  printerMaxXMm: number;
  printerMaxYMm: number;
  printerMaxZMm: number;
  minOrder3D: number;
  setupFee3D: number;
  supportFeePercent: number;
  infillBaseShellRatio: number;
  layer012Multiplier: number;
  layer020Multiplier: number;
  layer028Multiplier: number;
  gramsPerHourSpeed: number;
  machineCostPerHour: number;
  bulkDiscount5Percent: number;
  bulkDiscount10Percent: number;

  laserMaxXMm: number;
  laserMaxYMm: number;
  minOrderLaser: number;
  setupFeeLaser: number;
  depositPercent: number;
}

export interface ShippingZone {
  id: string;
  nameAr: string;
  nameEn: string;
  price: number;
  etaAr: string;
  etaEn: string;
  isActive: boolean;
}

export type CartItemType = 'course' | '3d_print' | 'laser_cut' | 'student_project';

export interface CartItem {
  id: string;
  type: CartItemType;
  titleAr: string;
  titleEn: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  specs: Record<string, string | number | boolean>;
  fileName?: string;
  fileDataUrl?: string;
  manualQuote?: boolean;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentType: PaymentType;
  paymentStatus: PaymentStatus;
  receiptUrl?: string;
  receiptName?: string;
  deliveryMethod: DeliveryMethod;
  shippingZone?: string;
  shippingAddress?: string;
  shippingCost: number;
  promoCode?: string;
  discountAmount: number;
  subtotal: number;
  total: number;
  depositAmount: number;
  customerNotes?: string;
  internalNotes?: string;
  items: CartItem[];
  createdAt: string;
  updatedAt: string;
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  senderId?: string;
  senderName: string;
  senderRole: UserRole;
  body: string;
  attachmentUrl?: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  subject: string;
  orderNumber?: string;
  status: 'open' | 'answered' | 'closed';
  messages: TicketMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface PortfolioItem {
  id: string;
  titleAr: string;
  titleEn: string;
  category: 'ugv' | 'electronics' | '3d_print' | 'laser' | 'graduation';
  descriptionAr: string;
  descriptionEn: string;
  tags: string[];
  accentColor: string;
  isActive: boolean;
}

export interface PromoCode {
  id: string;
  code: string;
  discountPercent: number;
  maxDiscount?: number;
  minOrder: number;
  isActive: boolean;
}

export interface Certificate {
  id: string;
  code: string;
  studentName: string;
  courseTitleAr: string;
  courseTitleEn: string;
  issuedAt: string;
  grade: string;
  isValid: boolean;
}

export interface SiteSettings {
  brandName: string;
  taglineAr: string;
  taglineEn: string;
  heroTitleAr: string;
  heroTitleEn: string;
  heroSubtitleAr: string;
  heroSubtitleEn: string;
  announcementAr: string;
  announcementEn: string;
  showAnnouncement: boolean;
  whatsapp: string;
  phone: string;
  email: string;
  facebookUrl: string;
  instapayHandle: string;
  vodafoneCash: string;
  addressAr: string;
  addressEn: string;
  workingHoursAr: string;
  workingHoursEn: string;
}

export interface AuditLog {
  id: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entity: string;
  details: string;
  createdAt: string;
}

export interface Parsed3DModel {
  fileName: string;
  fileSizeBytes: number;
  extension: string;
  supportedForPreview: boolean;
  volumeCm3: number;
  surfaceAreaCm2: number;
  dimensionsMm: { x: number; y: number; z: number };
  triangleCount: number;
  estimatedWeightSolidG: number;
  warnings: string[];
}

export interface ParsedLaserFile {
  fileName: string;
  fileSizeBytes: number;
  extension: string;
  supportedForPreview: boolean;
  dimensionsMm: { width: number; height: number };
  cutLengthMm: number;
  entityCount: number;
  svgPaths: string[];
  viewBox: string;
}
