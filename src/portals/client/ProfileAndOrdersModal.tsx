import React, { useState } from 'react';
import {
  FileText,
  LogOut,
  MessageSquare,
  Package,
  RefreshCw,
  Send,
  User as UserIcon,
} from 'lucide-react';
import { Modal } from '../../components/Modal';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/StatusBadge';
import { InvoiceModal } from '../../components/InvoiceModal';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';
import { formatDate, formatEGP, ORDER_STATUS_META, ORDER_STATUS_STEPS } from '../../lib/format';
import type { Order } from '../../types';

interface ProfileAndOrdersModalProps {
  open: boolean;
  onClose: () => void;
}

export const ProfileAndOrdersModal: React.FC<ProfileAndOrdersModalProps> = ({ open, onClose }) => {
  const { lang, notify } = useApp();
  const { user, signOut, updateProfile } = useAuth();
  const { orders, tickets, replyToTicket, siteSettings } = useData();
  const { addItem } = useCart();

  const [tab, setTab] = useState<'orders' | 'messages' | 'profile'>('orders');
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [university, setUniversity] = useState(user?.university || '');

  if (!user) return null;

  const myOrders = orders.filter(
    (o) =>
      o.userId === user.id || o.customerEmail.toLowerCase() === user.email.toLowerCase()
  );
  const myTickets = tickets.filter(
    (t) =>
      t.userId === user.id || t.customerEmail.toLowerCase() === user.email.toLowerCase()
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({ fullName, phone, university });
    notify(lang === 'ar' ? 'تم تحديث بيانات حسابك' : 'Profile updated');
  };

  const handleReorder = (order: Order) => {
    order.items.forEach((item) => {
      const { id: _id, ...rest } = item;
      addItem(rest);
    });
    notify(
      lang === 'ar' ? 'تمت إعادة إضافة عناصر الطلب إلى السلة' : 'Items re-added to cart'
    );
    onClose();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={lang === 'ar' ? 'حسابي وتتبع الطلبات' : 'My Account & Order Tracking'}
        maxWidthClass="max-w-3xl"
      >
        {/* Top User Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-botrix-gradient text-white font-black flex items-center justify-center">
              {user.fullName.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <div className="font-extrabold text-sm">{user.fullName}</div>
              <div className="text-xs text-slate-500">{user.email}</div>
            </div>
          </div>
          <button
            onClick={() => {
              signOut();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>{lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}</span>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-5 border-b border-slate-200 dark:border-white/10 pb-3">
          {[
            { id: 'orders' as const, icon: Package, ar: `طلباتي (${myOrders.length})`, en: `Orders (${myOrders.length})` },
            { id: 'messages' as const, icon: MessageSquare, ar: `الرسائل (${myTickets.length})`, en: `Messages (${myTickets.length})` },
            { id: 'profile' as const, icon: UserIcon, ar: 'البروفايل', en: 'Profile' },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold transition ${
                  tab === t.id
                    ? 'bg-botrix-gradient text-white shadow-glow-sm'
                    : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{lang === 'ar' ? t.ar : t.en}</span>
              </button>
            );
          })}
        </div>

        {/* Orders Tracking Tab */}
        {tab === 'orders' && (
          <div className="space-y-4">
            {myOrders.length === 0 ? (
              <div className="text-center py-12 text-sm text-slate-500">
                {lang === 'ar' ? 'لا توجد طلبات مسجلة لحسابك حتى الآن' : 'No orders yet'}
              </div>
            ) : (
              myOrders.map((order) => {
                const activeIdx = ORDER_STATUS_STEPS.indexOf(order.status);
                return (
                  <div
                    key={order.id}
                    className="p-5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-black text-base" dir="ltr">
                          {order.orderNumber}
                        </div>
                        <div className="text-xs text-slate-500">{formatDate(order.createdAt, lang)}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <PaymentStatusBadge status={order.paymentStatus} lang={lang} />
                        <OrderStatusBadge status={order.status} lang={lang} />
                      </div>
                    </div>

                    {/* Visual Progress Steps */}
                    {order.status !== 'cancelled' && (
                      <div className="flex items-center justify-between gap-1 overflow-x-auto pb-1">
                        {ORDER_STATUS_STEPS.map((st, idx) => {
                          const done = idx <= activeIdx;
                          return (
                            <div key={st} className="flex-1 min-w-[68px] text-center">
                              <div
                                className={`h-1.5 rounded-full mb-1.5 ${
                                  done ? 'bg-botrix-gradient' : 'bg-slate-200 dark:bg-white/10'
                                }`}
                              />
                              <div
                                className={`text-[10px] font-bold leading-tight ${
                                  done ? 'text-botrix-blue dark:text-botrix-cyan' : 'text-slate-400'
                                }`}
                              >
                                {lang === 'ar'
                                  ? ORDER_STATUS_META[st].ar
                                  : ORDER_STATUS_META[st].en}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-white/10">
                      <div className="text-sm font-black text-botrix-gradient">
                        {formatEGP(order.total, lang)} ({order.items.length}{' '}
                        {lang === 'ar' ? 'بند' : 'items'})
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setInvoiceOrder(order)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 dark:border-white/15 hover:border-botrix-cyan"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          {lang === 'ar' ? 'الفاتورة' : 'Invoice'}
                        </button>
                        <button
                          onClick={() => handleReorder(order)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-botrix-cyan/15 text-botrix-blue dark:text-botrix-cyan hover:bg-botrix-cyan/25"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          {lang === 'ar' ? 'إعادة الطلب' : 'Reorder'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Messages / Support Tickets Tab */}
        {tab === 'messages' && (
          <div className="space-y-4">
            {myTickets.length === 0 ? (
              <div className="text-center py-12 text-sm text-slate-500">
                {lang === 'ar' ? 'لا توجد رسائل أو تذاكر دعم حالياً' : 'No messages yet'}
              </div>
            ) : (
              myTickets.map((tkt) => (
                <div
                  key={tkt.id}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-botrix-cyan">{tkt.ticketNumber}</div>
                      <div className="font-extrabold text-sm">{tkt.subject}</div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/15 text-blue-500">
                      {tkt.status}
                    </span>
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {tkt.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`p-3 rounded-xl text-xs ${
                          m.senderRole === 'client'
                            ? 'bg-white dark:bg-botrix-card ms-6'
                            : 'bg-botrix-cyan/15 border border-botrix-cyan/30 me-6'
                        }`}
                      >
                        <div className="font-bold mb-1 flex justify-between">
                          <span>{m.senderName}</span>
                          <span className="text-[10px] text-slate-500">
                            {formatDate(m.createdAt, lang)}
                          </span>
                        </div>
                        <p className="whitespace-pre-line">{m.body}</p>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={replyText[tkt.id] || ''}
                      onChange={(e) =>
                        setReplyText((p) => ({ ...p, [tkt.id]: e.target.value }))
                      }
                      placeholder={lang === 'ar' ? 'اكتب ردك...' : 'Write a reply...'}
                      className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-botrix-card border border-slate-200 dark:border-white/10 text-xs"
                    />
                    <button
                      onClick={async () => {
                        const text = (replyText[tkt.id] || '').trim();
                        if (!text) return;
                        await replyToTicket(tkt.id, {
                          senderId: user.id,
                          senderName: user.fullName,
                          senderRole: 'client',
                          body: text,
                        });
                        setReplyText((p) => ({ ...p, [tkt.id]: '' }));
                      }}
                      className="px-3.5 py-2 rounded-xl bg-botrix-gradient text-white"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Profile Edit Tab */}
        {tab === 'profile' && (
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <label className="block">
              <span className="text-xs font-bold text-slate-500 mb-1 block">
                {lang === 'ar' ? 'الاسم بالكامل' : 'Full Name'}
              </span>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-slate-500 mb-1 block">
                {lang === 'ar' ? 'رقم الهاتف / واتساب' : 'Phone / WhatsApp'}
              </span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-slate-500 mb-1 block">
                {lang === 'ar' ? 'الجامعة / الكلية' : 'University / Faculty'}
              </span>
              <input
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm"
              />
            </label>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-botrix-gradient text-white text-sm font-extrabold"
            >
              {lang === 'ar' ? 'حفظ التعديلات' : 'Save Changes'}
            </button>
          </form>
        )}
      </Modal>

      <InvoiceModal
        order={invoiceOrder}
        onClose={() => setInvoiceOrder(null)}
        lang={lang}
        siteSettings={siteSettings}
      />
    </>
  );
};
