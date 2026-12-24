import type { Lang, OrderStatus, PaymentMethod, PaymentStatus } from '../types';

export function formatEGP(amount: number, lang: Lang): string {
  const rounded = Math.round((Number.isFinite(amount) ? amount : 0) * 100) / 100;
  const formatted = new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
    maximumFractionDigits: rounded % 1 === 0 ? 0 : 2,
  }).format(rounded);
  return lang === 'ar' ? `${formatted} ج.م` : `${formatted} EGP`;
}

export function formatDate(iso: string, lang: Lang): string {
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function buildWhatsAppLink(phone: string, message?: string): string {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.startsWith('20') ? digits : digits.startsWith('0') ? `2${digits}` : `20${digits}`;
  const base = `https://wa.me/${normalized}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function formatDurationMinutes(minutes: number, lang: Lang): string {
  const mins = Math.max(1, Math.round(minutes));
  if (mins < 60) {
    return lang === 'ar' ? `${mins} دقيقة` : `${mins} min`;
  }
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (m === 0) {
    return lang === 'ar' ? `${h} ساعة` : `${h} hr`;
  }
  return lang === 'ar' ? `${h} س ${m} د` : `${h}h ${m}m`;
}

export function generateId(_prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // RFC-4122 v4 fallback UUID for Postgres uuid columns
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function generateOrderNumber(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  const year = new Date().getFullYear().toString().slice(-2);
  return `BTX-${year}${num}`;
}

export function generateTicketNumber(): string {
  const num = Math.floor(100 + Math.random() * 900);
  return `TKT-${num}`;
}

export const ORDER_STATUS_STEPS: OrderStatus[] = [
  'pending',
  'reviewing',
  'in_production',
  'quality_check',
  'ready',
  'shipped',
  'completed',
];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { ar: string; en: string; colorClass: string }
> = {
  pending: {
    ar: 'قيد الانتظار',
    en: 'Pending',
    colorClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
  },
  reviewing: {
    ar: 'مراجعة الملف',
    en: 'File Review',
    colorClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/30',
  },
  in_production: {
    ar: 'جاري التنفيذ',
    en: 'In Production',
    colorClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-300 border-blue-500/30',
  },
  quality_check: {
    ar: 'فحص الجودة',
    en: 'Quality Check',
    colorClass: 'bg-purple-500/15 text-purple-600 dark:text-purple-300 border-purple-500/30',
  },
  ready: {
    ar: 'جاهز للاستلام',
    en: 'Ready',
    colorClass: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
  },
  shipped: {
    ar: 'تم الشحن',
    en: 'Shipped',
    colorClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/30',
  },
  completed: {
    ar: 'مكتمل',
    en: 'Completed',
    colorClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
  },
  cancelled: {
    ar: 'ملغي',
    en: 'Cancelled',
    colorClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30',
  },
};

export const PAYMENT_METHOD_META: Record<PaymentMethod, { ar: string; en: string }> = {
  instapay: { ar: 'إنستاباي (InstaPay)', en: 'InstaPay' },
  vodafone_cash: { ar: 'فودافون كاش', en: 'Vodafone Cash' },
  cash_on_pickup: { ar: 'كاش عند الاستلام', en: 'Cash on Pickup' },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { ar: string; en: string; colorClass: string }
> = {
  unpaid: {
    ar: 'غير مدفوع',
    en: 'Unpaid',
    colorClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30',
  },
  deposit_paid: {
    ar: 'تم دفع العربون',
    en: 'Deposit Paid',
    colorClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
  },
  paid: {
    ar: 'مدفوع بالكامل',
    en: 'Paid',
    colorClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
  },
  refunded: {
    ar: 'مُسترد',
    en: 'Refunded',
    colorClass: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30',
  },
};
