import React from 'react';
import { Printer } from 'lucide-react';
import { Modal } from './Modal';
import { BrandLogo } from './BrandLogo';
import { formatDate, formatEGP, PAYMENT_METHOD_META } from '../lib/format';
import type { Lang, Order, SiteSettings } from '../types';

interface InvoiceModalProps {
  order: Order | null;
  onClose: () => void;
  lang: Lang;
  siteSettings: SiteSettings;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({
  order,
  onClose,
  lang,
  siteSettings,
}) => {
  if (!order) return null;

  return (
    <Modal
      open={Boolean(order)}
      onClose={onClose}
      title={lang === 'ar' ? `فاتورة طلب ${order.orderNumber}` : `Invoice ${order.orderNumber}`}
      maxWidthClass="max-w-2xl"
    >
      <div id="botrix-invoice-print" className="space-y-5 text-slate-800 dark:text-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/10">
          <BrandLogo size="md" />
          <div className="text-end text-xs space-y-0.5 text-slate-500 dark:text-slate-400">
            <div className="font-extrabold text-base text-slate-900 dark:text-white">
              {order.orderNumber}
            </div>
            <div>{formatDate(order.createdAt, lang)}</div>
            <div>WhatsApp: {siteSettings.whatsapp}</div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 text-sm bg-slate-50 dark:bg-white/5 p-4 rounded-xl">
          <div>
            <div className="text-xs font-bold text-slate-500 mb-1">
              {lang === 'ar' ? 'بيانات العميل' : 'Customer'}
            </div>
            <div className="font-bold">{order.customerName}</div>
            <div>{order.customerPhone}</div>
            <div className="text-xs text-slate-500">{order.customerEmail}</div>
          </div>
          <div>
            <div className="text-xs font-bold text-slate-500 mb-1">
              {lang === 'ar' ? 'التسليم والدفع' : 'Delivery & Payment'}
            </div>
            <div>
              {order.deliveryMethod === 'shipping'
                ? `${lang === 'ar' ? 'شحن إلى:' : 'Shipping:'} ${order.shippingZone || ''} ${order.shippingAddress || ''}`
                : lang === 'ar'
                  ? 'استلام مباشر من المقر'
                  : 'Workshop Pickup'}
            </div>
            <div>{lang === 'ar' ? PAYMENT_METHOD_META[order.paymentMethod].ar : PAYMENT_METHOD_META[order.paymentMethod].en}</div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 text-xs text-slate-500">
                <th className="py-2 text-start">{lang === 'ar' ? 'البند' : 'Item'}</th>
                <th className="py-2 text-center">{lang === 'ar' ? 'الكمية' : 'Qty'}</th>
                <th className="py-2 text-end">{lang === 'ar' ? 'السعر' : 'Unit'}</th>
                <th className="py-2 text-end">{lang === 'ar' ? 'الإجمالي' : 'Total'}</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.id} className="border-b border-slate-100 dark:border-white/5">
                  <td className="py-2.5 font-semibold">
                    {lang === 'ar' ? item.titleAr : item.titleEn}
                  </td>
                  <td className="py-2.5 text-center">{item.quantity}</td>
                  <td className="py-2.5 text-end">{formatEGP(item.unitPrice, lang)}</td>
                  <td className="py-2.5 text-end font-bold">{formatEGP(item.totalPrice, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ms-auto max-w-xs space-y-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">{lang === 'ar' ? 'المجموع الفرعي' : 'Subtotal'}</span>
            <span>{formatEGP(order.subtotal, lang)}</span>
          </div>
          {order.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-600">
              <span>{lang === 'ar' ? 'الخصم' : 'Discount'}</span>
              <span>-{formatEGP(order.discountAmount, lang)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-slate-500">{lang === 'ar' ? 'الشحن' : 'Shipping'}</span>
            <span>{formatEGP(order.shippingCost, lang)}</span>
          </div>
          <div className="flex justify-between text-base font-extrabold pt-2 border-t border-slate-200 dark:border-white/10">
            <span>{lang === 'ar' ? 'الإجمالي الكلي' : 'Total'}</span>
            <span className="text-botrix-gradient">{formatEGP(order.total, lang)}</span>
          </div>
        </div>
      </div>

      <div className="mt-6 flex justify-end gap-2">
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-botrix-gradient text-white text-sm font-bold shadow-glow-sm hover:opacity-95 transition"
        >
          <Printer className="w-4 h-4" />
          {lang === 'ar' ? 'طباعة / حفظ PDF' : 'Print / Save PDF'}
        </button>
      </div>
    </Modal>
  );
};
