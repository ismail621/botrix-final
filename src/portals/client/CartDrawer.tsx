import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';
import { formatEGP } from '../../lib/format';
import type { DeliveryMethod, Order, PaymentMethod, PaymentType } from '../../types';

interface CartDrawerProps {
  onOrderCreated: (order: Order) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ onOrderCreated }) => {
  const { lang, notify } = useApp();
  const { user } = useAuth();
  const { items, isOpen, setIsOpen, updateQty, removeItem, clearCart, subtotal } = useCart();
  const { shippingZones, promoCodes, pricingSettings, siteSettings, createOrder } = useData();

  const activeZones = useMemo(() => shippingZones.filter((z) => z.isActive), [shippingZones]);

  const [step, setStep] = useState<'cart' | 'checkout' | 'done'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('pickup');
  const [selectedZoneId, setSelectedZoneId] = useState(activeZones[0]?.id || '');
  const [shippingAddress, setShippingAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('instapay');
  const [paymentType, setPaymentType] = useState<PaymentType>('deposit');
  const [receiptName, setReceiptName] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string>('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [notes, setNotes] = useState('');
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedZone = activeZones.find((z) => z.id === selectedZoneId) || activeZones[0];
  const shippingCost = deliveryMethod === 'shipping' && selectedZone ? selectedZone.price : 0;
  const finalTotal = Math.max(0, Math.round(subtotal - discountAmount + shippingCost));
  const amountDueNow =
    paymentType === 'full'
      ? finalTotal
      : Math.round(finalTotal * (pricingSettings.depositPercent / 100));

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    const match = promoCodes.find((p) => p.isActive && p.code.toUpperCase() === code);
    if (!match) {
      notify(lang === 'ar' ? 'كود الخصم غير صحيح' : 'Invalid promo code', 'error');
      return;
    }
    if (subtotal < match.minOrder) {
      notify(
        lang === 'ar'
          ? `الحد الأدنى لاستخدام الكود ${formatEGP(match.minOrder, lang)}`
          : `Minimum order for this code is ${formatEGP(match.minOrder, lang)}`,
        'error'
      );
      return;
    }
    const rawDiscount = (subtotal * match.discountPercent) / 100;
    const capped = match.maxDiscount ? Math.min(rawDiscount, match.maxDiscount) : rawDiscount;
    setAppliedPromo(match.code);
    setDiscountAmount(Math.round(capped));
    notify(
      lang === 'ar'
        ? `تم تطبيق خصم ${match.discountPercent}% (${match.code})`
        : `Promo ${match.code} applied (-${match.discountPercent}%)`
    );
  };

  const handleReceiptChange = (file: File) => {
    setReceiptName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setReceiptUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const openCheckout = () => {
    setCustomerName((p) => p || user?.fullName || '');
    setCustomerEmail((p) => p || user?.email || '');
    setCustomerPhone((p) => p || user?.phone || '');
    setStep('checkout');
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const order = await createOrder({
        userId: user?.id,
        customerName,
        customerEmail,
        customerPhone,
        paymentMethod,
        paymentType,
        receiptUrl: receiptUrl || undefined,
        receiptName: receiptName || undefined,
        deliveryMethod,
        shippingZone: deliveryMethod === 'shipping' ? selectedZone?.nameEn : undefined,
        shippingAddress: deliveryMethod === 'shipping' ? shippingAddress : undefined,
        shippingCost,
        promoCode: appliedPromo || undefined,
        discountAmount,
        customerNotes: notes || undefined,
        items,
      });
      setCreatedOrder(order);
      clearCart();
      setStep('done');
      onOrderCreated(order);
      notify(
        lang === 'ar'
          ? `تم تأكيد طلبك برقم ${order.orderNumber}!`
          : `Order ${order.orderNumber} placed!`
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-950/60 backdrop-blur-sm flex justify-end"
      onClick={() => setIsOpen(false)}
    >
      <div
        className="w-full max-w-md h-full bg-white dark:bg-botrix-surface border-s border-slate-200 dark:border-white/10 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2 font-extrabold text-base">
            <ShoppingBag className="w-5 h-5 text-botrix-cyan" />
            <span>
              {step === 'cart'
                ? lang === 'ar'
                  ? `سلة الطلبات (${items.length})`
                  : `Shopping Cart (${items.length})`
                : step === 'checkout'
                  ? lang === 'ar'
                    ? 'إتمام الطلب'
                    : 'Checkout'
                  : lang === 'ar'
                    ? 'تم تأكيد الطلب'
                    : 'Order Confirmed'}
            </span>
          </div>
          <button
            onClick={() => {
              setIsOpen(false);
              if (step === 'done') setStep('cart');
            }}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {step === 'cart' && (
            <>
              {items.length === 0 ? (
                <div className="text-center py-20 text-slate-500">
                  <ShoppingBag className="w-12 h-12 mx-auto opacity-30 mb-3" />
                  <p className="font-bold">
                    {lang === 'ar' ? 'السلة فارغة حالياً' : 'Your cart is empty'}
                  </p>
                  <p className="text-xs mt-1">
                    {lang === 'ar'
                      ? 'أضف كورس أو ارفع ملف 3D / ليزر للبدء'
                      : 'Add a course or upload a 3D/Laser file to start'}
                  </p>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-botrix-cyan/15 text-botrix-blue dark:text-botrix-cyan">
                          {item.type.replace('_', ' ')}
                        </span>
                        <h4 className="text-sm font-extrabold mt-1">
                          {lang === 'ar' ? item.titleAr : item.titleEn}
                        </h4>
                      </div>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {Object.entries(item.specs)
                        .slice(0, 5)
                        .map(([k, v]) => (
                          <span
                            key={k}
                            className="px-2 py-0.5 rounded bg-white dark:bg-botrix-card border border-slate-200 dark:border-white/5"
                          >
                            {k}: {String(v)}
                          </span>
                        ))}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-white/10">
                      {item.type !== 'course' ? (
                        <div className="inline-flex items-center gap-2 bg-white dark:bg-botrix-card rounded-lg border border-slate-200 dark:border-white/10 p-1">
                          <button
                            onClick={() => updateQty(item.id, item.quantity - 1)}
                            className="p-1 hover:bg-slate-100 dark:hover:bg-white/10 rounded"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-extrabold px-2">{item.quantity}</span>
                          <button
                            onClick={() => updateQty(item.id, item.quantity + 1)}
                            className="p-1 hover:bg-slate-100 dark:hover:bg-white/10 rounded"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500">1x</span>
                      )}

                      <div className="font-black text-sm text-botrix-gradient">
                        {item.manualQuote
                          ? lang === 'ar'
                            ? 'تسعير يدوي'
                            : 'Manual Quote'
                          : formatEGP(item.totalPrice, lang)}
                      </div>
                    </div>
                  </div>
                ))
              )}

              {items.length > 0 && (
                <div className="flex gap-2 pt-2">
                  <div className="relative flex-1">
                    <Tag className="w-4 h-4 text-slate-400 absolute top-3 start-3" />
                    <input
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder={lang === 'ar' ? 'كود خصم (BOTRIX10)' : 'Promo code (BOTRIX10)'}
                      className="w-full ps-9 pe-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs font-bold uppercase"
                      dir="ltr"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-extrabold"
                  >
                    {lang === 'ar' ? 'تطبيق' : 'Apply'}
                  </button>
                </div>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="botrix-checkout-form" onSubmit={handleSubmitOrder} className="space-y-4">
              <div className="space-y-2.5">
                <div className="text-xs font-extrabold text-botrix-cyan">
                  {lang === 'ar' ? '1. بيانات العميل' : '1. Customer Details'}
                </div>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={lang === 'ar' ? 'الاسم بالكامل' : 'Full Name'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm"
                />
                <input
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder={lang === 'ar' ? 'رقم الهاتف / واتساب' : 'Phone / WhatsApp'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm"
                />
                <input
                  required
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder={lang === 'ar' ? 'البريد الإلكتروني' : 'Email'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm"
                />
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-extrabold text-botrix-cyan">
                  {lang === 'ar' ? '2. طريقة الاستلام' : '2. Delivery Method'}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('pickup')}
                    className={`py-2.5 rounded-xl text-xs font-extrabold border ${
                      deliveryMethod === 'pickup'
                        ? 'border-botrix-cyan bg-botrix-cyan/15 text-botrix-blue dark:text-botrix-cyan'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    {lang === 'ar' ? 'استلام من المقر (مجاني)' : 'Pickup (Free)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('shipping')}
                    className={`py-2.5 rounded-xl text-xs font-extrabold border ${
                      deliveryMethod === 'shipping'
                        ? 'border-botrix-cyan bg-botrix-cyan/15 text-botrix-blue dark:text-botrix-cyan'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    {lang === 'ar' ? 'شحن للمحافظات' : 'Shipping'}
                  </button>
                </div>

                {deliveryMethod === 'shipping' && (
                  <div className="space-y-2">
                    <select
                      value={selectedZoneId}
                      onChange={(e) => setSelectedZoneId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-botrix-card border border-slate-200 dark:border-white/10 text-xs font-bold"
                    >
                      {activeZones.map((z) => (
                        <option key={z.id} value={z.id}>
                          {lang === 'ar' ? z.nameAr : z.nameEn} — {formatEGP(z.price, lang)} (
                          {lang === 'ar' ? z.etaAr : z.etaEn})
                        </option>
                      ))}
                    </select>
                    <input
                      required
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      placeholder={lang === 'ar' ? 'العنوان بالتفصيل' : 'Detailed shipping address'}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-extrabold text-botrix-cyan">
                  {lang === 'ar' ? '3. طريقة الدفع' : '3. Payment Method'}
                </div>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-botrix-card border border-slate-200 dark:border-white/10 text-xs font-bold"
                >
                  <option value="instapay">
                    InstaPay ({siteSettings.instapayHandle})
                  </option>
                  <option value="vodafone_cash">
                    Vodafone Cash ({siteSettings.vodafoneCash})
                  </option>
                  <option value="cash_on_pickup">
                    {lang === 'ar' ? 'كاش عند الاستلام' : 'Cash on Pickup'}
                  </option>
                </select>

                {paymentMethod !== 'cash_on_pickup' && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentType('deposit')}
                        className={`py-2 rounded-xl text-xs font-bold border ${
                          paymentType === 'deposit'
                            ? 'border-botrix-purple bg-botrix-purple/15 text-botrix-purple'
                            : 'border-slate-200 dark:border-white/10'
                        }`}
                      >
                        {lang === 'ar'
                          ? `عربون ${pricingSettings.depositPercent}%`
                          : `${pricingSettings.depositPercent}% Deposit`}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentType('full')}
                        className={`py-2 rounded-xl text-xs font-bold border ${
                          paymentType === 'full'
                            ? 'border-botrix-purple bg-botrix-purple/15 text-botrix-purple'
                            : 'border-slate-200 dark:border-white/10'
                        }`}
                      >
                        {lang === 'ar' ? 'المبلغ بالكامل' : 'Full Amount'}
                      </button>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-white/5 text-xs space-y-1">
                      <div>
                        {lang === 'ar' ? 'حوّل مبلغ' : 'Transfer'}{' '}
                        <strong className="text-botrix-cyan">{formatEGP(amountDueNow, lang)}</strong>{' '}
                        {lang === 'ar' ? 'إلى:' : 'to:'}{' '}
                        <strong dir="ltr">
                          {paymentMethod === 'instapay'
                            ? siteSettings.instapayHandle
                            : siteSettings.vodafoneCash}
                        </strong>
                      </div>
                      <label className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-botrix-card border border-slate-200 dark:border-white/10 cursor-pointer font-bold">
                        <Upload className="w-3.5 h-3.5 text-botrix-cyan" />
                        <span>
                          {receiptName ||
                            (lang === 'ar' ? 'رفع إيصال التحويل (اختياري)' : 'Upload Receipt (optional)')}
                        </span>
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleReceiptChange(f);
                          }}
                        />
                      </label>
                    </div>
                  </>
                )}
              </div>

              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={lang === 'ar' ? 'ملاحظات إضافية على الطلب...' : 'Additional notes...'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs"
              />
            </form>
          )}

          {step === 'done' && createdOrder && (
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-500">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-black">
                {lang === 'ar' ? 'تم استلام طلبك بنجاح!' : 'Order Placed Successfully!'}
              </h3>
              <div className="p-4 rounded-2xl bg-slate-100 dark:bg-white/5 space-y-1">
                <div className="text-xs text-slate-500">
                  {lang === 'ar' ? 'رقم تتبع الطلب' : 'Order Tracking Number'}
                </div>
                <div className="text-2xl font-black text-botrix-gradient" dir="ltr">
                  {createdOrder.orderNumber}
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'ar'
                  ? 'تقدر تتابع كل مراحل التنفيذ من بروفايلك أو تتواصل معنا عبر واتساب.'
                  : 'You can track every stage live from your profile or contact us via WhatsApp.'}
              </p>
              <button
                onClick={() => {
                  setStep('cart');
                  setIsOpen(false);
                }}
                className="px-6 py-3 rounded-xl bg-botrix-gradient text-white text-sm font-extrabold"
              >
                {lang === 'ar' ? 'العودة للموقع' : 'Back to Store'}
              </button>
            </div>
          )}
        </div>

        {/* Footer Totals & CTA */}
        {step !== 'done' && items.length > 0 && (
          <div className="p-5 border-t border-slate-200 dark:border-white/10 space-y-2.5 bg-slate-50/70 dark:bg-botrix-navy/60">
            <div className="flex justify-between text-xs text-slate-500">
              <span>{lang === 'ar' ? 'المجموع الفرعي' : 'Subtotal'}</span>
              <span>{formatEGP(subtotal, lang)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-xs font-bold text-emerald-500">
                <span>
                  {lang === 'ar' ? 'خصم' : 'Discount'} ({appliedPromo})
                </span>
                <span>-{formatEGP(discountAmount, lang)}</span>
              </div>
            )}
            {step === 'checkout' && (
              <div className="flex justify-between text-xs text-slate-500">
                <span>{lang === 'ar' ? 'الشحن' : 'Shipping'}</span>
                <span>{formatEGP(shippingCost, lang)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-black pt-1">
              <span>{lang === 'ar' ? 'الإجمالي' : 'Total'}</span>
              <span className="text-botrix-gradient">{formatEGP(finalTotal, lang)}</span>
            </div>

            {step === 'cart' ? (
              <button
                onClick={openCheckout}
                className="w-full py-3.5 rounded-2xl bg-botrix-gradient text-white font-extrabold text-sm shadow-glow hover:opacity-95 transition"
              >
                {lang === 'ar' ? 'متابعة لإتمام الطلب' : 'Proceed to Checkout'}
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 py-3 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-bold"
                >
                  {lang === 'ar' ? 'رجوع' : 'Back'}
                </button>
                <button
                  type="submit"
                  form="botrix-checkout-form"
                  disabled={submitting}
                  className="flex-1 py-3 rounded-xl bg-botrix-gradient text-white font-extrabold text-sm shadow-glow disabled:opacity-60"
                >
                  {submitting
                    ? '...'
                    : lang === 'ar'
                      ? 'تأكيد الطلب الآن'
                      : 'Confirm Order'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
