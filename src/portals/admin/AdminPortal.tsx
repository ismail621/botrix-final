import React, { useMemo, useState } from 'react';
import {
  Eye,
  FileText,
  Globe,
  Headphones,
  Lock,
  LogOut,
  MessageCircle,
  MessageSquare,
  Moon,
  Package,
  Search,
  Send,
  ShieldAlert,
  Sun,
} from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { InvoiceModal } from '../../components/InvoiceModal';
import { Modal } from '../../components/Modal';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { buildWhatsAppLink, formatDate, formatEGP } from '../../lib/format';
import type { Order, PortalName } from '../../types';

interface AdminPortalProps {
  onSwitchPortal?: (portal: PortalName) => void;
  showPortalSwitcher?: boolean;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({
  onSwitchPortal,
  showPortalSwitcher = true,
}) => {
  const { lang, toggleLang, theme, toggleTheme, notify } = useApp();
  const { user, signIn, signOut, isDemoMode, demoQuickLogin } = useAuth();
  const { orders, tickets, replyToTicket, updateTicketStatus, siteSettings } = useData();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // STRICTLY 2 TABS ONLY: Orders (read-only) & Messages (reply)
  const [tab, setTab] = useState<'orders' | 'messages'>('orders');
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [activeTicketId, setActiveTicketId] = useState<string>(tickets[0]?.id || '');
  const [replyBody, setReplyBody] = useState('');

  const isAuthorized = user && (user.role === 'admin' || user.role === 'manager');

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q)
    );
  }, [orders, search]);

  const activeTicket = tickets.find((t) => t.id === activeTicketId) || tickets[0] || null;
  const openTicketsCount = tickets.filter((t) => t.status === 'open').length;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const res = await signIn(email, password);
    if (!res.ok) setAuthError(res.error || 'Login failed');
  };

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-botrix-navy flex items-center justify-center p-4">
        <div className="w-full max-w-md glass-card rounded-3xl p-8 space-y-5 shadow-2xl">
          <div className="text-center space-y-2">
            <BrandLogo size="md" subtitle="ADMIN SUPPORT PORTAL" />
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30 text-xs font-extrabold">
              <Headphones className="w-3.5 h-3.5" />
              <span>
                {lang === 'ar'
                  ? 'صلاحية محدودة: عرض الطلبات والرد على الرسائل فقط'
                  : 'Scoped Access: View Orders & Reply to Messages Only'}
              </span>
            </div>
          </div>

          {user && user.role === 'client' && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'حسابك الحالي عميل — لا تملك صلاحية دخول لوحة الـ Admin.'
                  : 'Your current account is a Client — Admin access denied.'}
              </span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@botrix.com"
              className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm"
            />
            {authError && <div className="text-xs font-bold text-rose-500">{authError}</div>}
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-extrabold text-sm shadow-lg"
            >
              <Lock className="w-4 h-4 inline me-1.5" />
              {lang === 'ar' ? 'دخول لوحة الـ Admin' : 'Sign In to Admin Portal'}
            </button>
          </form>

          {isDemoMode && (
            <button
              type="button"
              onClick={() => demoQuickLogin('admin')}
              className="w-full py-2.5 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-extrabold hover:bg-amber-500/25 transition"
            >
              {lang === 'ar'
                ? 'دخول تجريبي سريع كـ Admin (admin@botrix.com)'
                : 'Quick Demo Login as Admin'}
            </button>
          )}

          {showPortalSwitcher && onSwitchPortal && (
            <button
              type="button"
              onClick={() => onSwitchPortal('client')}
              className="w-full text-xs font-bold text-slate-500 hover:text-botrix-cyan"
            >
              ← {lang === 'ar' ? 'العودة لموقع العميل' : 'Back to Client Store'}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-botrix-navy text-slate-900 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 glass-card border-x-0 border-t-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" subtitle="ADMIN SUPPORT" />
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30 text-[11px] font-extrabold">
              {lang === 'ar' ? 'عرض الطلبات والرسائل فقط' : 'Orders View & Chat Only'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {showPortalSwitcher && onSwitchPortal && (
              <div className="hidden md:flex items-center gap-1.5 text-[11px]">
                <button
                  onClick={() => onSwitchPortal('client')}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-white/5 font-bold hover:text-botrix-cyan"
                >
                  {lang === 'ar' ? 'الموقع' : 'Store'}
                </button>
                <button
                  onClick={() => onSwitchPortal('manager')}
                  className="px-2.5 py-1.5 rounded-lg bg-purple-500/15 text-purple-600 dark:text-purple-300 font-bold"
                >
                  Manager
                </button>
              </div>
            )}
            <button
              onClick={toggleLang}
              className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-extrabold inline-flex items-center gap-1"
            >
              <Globe className="w-3.5 h-3.5 text-amber-500" />
              {lang === 'ar' ? 'EN' : 'عربي'}
            </button>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-slate-200 dark:border-white/10"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
            <button
              onClick={signOut}
              className="p-2 rounded-xl text-rose-500 bg-rose-500/10 hover:bg-rose-500/20"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Strictly 2 Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setTab('orders')}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-extrabold transition ${
              tab === 'orders'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg'
                : 'glass-card text-slate-600 dark:text-slate-300'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>
              {lang === 'ar' ? `الطلبات (${orders.length})` : `Orders (${orders.length})`}
            </span>
          </button>
          <button
            onClick={() => setTab('messages')}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-extrabold transition ${
              tab === 'messages'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg'
                : 'glass-card text-slate-600 dark:text-slate-300'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>
              {lang === 'ar'
                ? `الرسائل والرد (${openTicketsCount} مفتوحة)`
                : `Messages (${openTicketsCount} open)`}
            </span>
          </button>
        </div>

        {/* ORDERS TAB (READ-ONLY) */}
        {tab === 'orders' && (
          <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black">
                  {lang === 'ar' ? 'متابعة الطلبات (قراءة فقط)' : 'Orders Overview (Read-Only)'}
                </h2>
                <p className="text-xs text-slate-500">
                  {lang === 'ar'
                    ? 'تعديل الأسعار أو حالات الدفع أو الكورسات متاح فقط في لوحة Manager.'
                    : 'Editing prices, courses, or order statuses is restricted to the Manager portal.'}
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute top-3 start-3" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={lang === 'ar' ? 'بحث برقم الطلب أو الاسم...' : 'Search order # or name...'}
                  className="w-full ps-9 pe-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs font-bold"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/10 text-xs text-slate-500">
                    <th className="py-3 px-2 text-start">{lang === 'ar' ? 'رقم الطلب' : 'Order #'}</th>
                    <th className="py-3 px-2 text-start">{lang === 'ar' ? 'العميل' : 'Customer'}</th>
                    <th className="py-3 px-2 text-start">{lang === 'ar' ? 'البنود' : 'Items'}</th>
                    <th className="py-3 px-2 text-center">{lang === 'ar' ? 'الحالة' : 'Status'}</th>
                    <th className="py-3 px-2 text-center">{lang === 'ar' ? 'الدفع' : 'Payment'}</th>
                    <th className="py-3 px-2 text-end">{lang === 'ar' ? 'الإجمالي' : 'Total'}</th>
                    <th className="py-3 px-2 text-end">{lang === 'ar' ? 'عرض' : 'View'}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-b border-slate-100 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-white/5"
                    >
                      <td className="py-3 px-2 font-black" dir="ltr">
                        {order.orderNumber}
                      </td>
                      <td className="py-3 px-2">
                        <div className="font-bold">{order.customerName}</div>
                        <div className="text-[11px] text-slate-500" dir="ltr">
                          {order.customerPhone}
                        </div>
                      </td>
                      <td className="py-3 px-2 text-xs text-slate-600 dark:text-slate-300">
                        {order.items.length} {lang === 'ar' ? 'عنصر' : 'item(s)'}
                      </td>
                      <td className="py-3 px-2 text-center">
                        <OrderStatusBadge status={order.status} lang={lang} />
                      </td>
                      <td className="py-3 px-2 text-center">
                        <PaymentStatusBadge status={order.paymentStatus} lang={lang} />
                      </td>
                      <td className="py-3 px-2 text-end font-black">
                        {formatEGP(order.total, lang)}
                      </td>
                      <td className="py-3 px-2 text-end">
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() => setSelectedOrder(order)}
                            className="p-2 rounded-lg bg-slate-100 dark:bg-white/10 hover:text-amber-500"
                            title="Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <a
                            href={buildWhatsAppLink(
                              order.customerPhone,
                              `مرحباً ${order.customerName}، بخصوص طلبك رقم ${order.orderNumber} في Botrix`
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            title="WhatsApp"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MESSAGES TAB (REPLY) */}
        {tab === 'messages' && (
          <div className="grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 glass-card rounded-3xl p-4 space-y-2 max-h-[600px] overflow-y-auto">
              <div className="text-xs font-extrabold text-slate-500 px-2 pb-1">
                {lang === 'ar' ? 'صندوق رسائل العملاء' : 'Customer Inbox'}
              </div>
              {tickets.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTicketId(t.id)}
                  className={`w-full text-start p-3.5 rounded-2xl border transition ${
                    activeTicket?.id === t.id
                      ? 'border-amber-500 bg-amber-500/10'
                      : 'border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-bold text-amber-600 dark:text-amber-400">
                      {t.ticketNumber}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold ${
                        t.status === 'open'
                          ? 'bg-rose-500/15 text-rose-500'
                          : 'bg-emerald-500/15 text-emerald-500'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                  <div className="font-extrabold text-sm truncate">{t.customerName}</div>
                  <div className="text-xs text-slate-500 truncate mt-0.5">{t.subject}</div>
                </button>
              ))}
            </div>

            <div className="lg:col-span-8 glass-card rounded-3xl p-5 flex flex-col min-h-[520px]">
              {activeTicket ? (
                <>
                  <div className="pb-4 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-amber-500">
                        {activeTicket.ticketNumber} · {activeTicket.customerEmail}
                      </div>
                      <h3 className="text-lg font-black">{activeTicket.subject}</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      {activeTicket.customerPhone && (
                        <a
                          href={buildWhatsAppLink(activeTicket.customerPhone)}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp
                        </a>
                      )}
                      <select
                        value={activeTicket.status}
                        onChange={(e) =>
                          updateTicketStatus(
                            activeTicket.id,
                            e.target.value as 'open' | 'answered' | 'closed'
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-botrix-card border border-slate-200 dark:border-white/10 text-xs font-bold"
                      >
                        <option value="open">Open</option>
                        <option value="answered">Answered</option>
                        <option value="closed">Closed</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto py-4 space-y-3">
                    {activeTicket.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`p-3.5 rounded-2xl text-sm max-w-[85%] ${
                          m.senderRole === 'client'
                            ? 'bg-slate-100 dark:bg-white/5 me-auto'
                            : 'bg-amber-500/15 border border-amber-500/30 ms-auto'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 text-[11px] font-bold mb-1">
                          <span>{m.senderName}</span>
                          <span className="text-slate-400">{formatDate(m.createdAt, lang)}</span>
                        </div>
                        <p className="whitespace-pre-line">{m.body}</p>
                      </div>
                    ))}
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!replyBody.trim() || !user) return;
                      await replyToTicket(activeTicket.id, {
                        senderId: user.id,
                        senderName: user.fullName,
                        senderRole: user.role,
                        body: replyBody.trim(),
                      });
                      setReplyBody('');
                      notify(lang === 'ar' ? 'تم إرسال الرد للعميل' : 'Reply sent!');
                    }}
                    className="pt-3 border-t border-slate-200 dark:border-white/10 flex gap-2"
                  >
                    <input
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      placeholder={lang === 'ar' ? 'اكتب ردك على العميل...' : 'Type your reply...'}
                      className="flex-1 px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-amber-500"
                    />
                    <button
                      type="submit"
                      className="px-5 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-extrabold text-sm inline-flex items-center gap-1.5"
                    >
                      <Send className="w-4 h-4" />
                      <span>{lang === 'ar' ? 'رد' : 'Reply'}</span>
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
                  {lang === 'ar' ? 'اختر رسالة للعرض والرد' : 'Select a message thread'}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Read-Only Order Details Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `${selectedOrder.orderNumber} (${lang === 'ar' ? 'قراءة فقط' : 'Read-Only'})` : ''}
      >
        {selectedOrder && (
          <div className="space-y-4 text-sm">
            <div className="grid sm:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-white/5">
              <div>
                <div className="text-xs text-slate-500">{lang === 'ar' ? 'العميل' : 'Customer'}</div>
                <div className="font-bold">{selectedOrder.customerName}</div>
                <div dir="ltr">{selectedOrder.customerPhone}</div>
                <div className="text-xs text-slate-500">{selectedOrder.customerEmail}</div>
              </div>
              <div className="space-y-1">
                <OrderStatusBadge status={selectedOrder.status} lang={lang} />
                <div className="pt-1 font-black text-lg text-botrix-gradient">
                  {formatEGP(selectedOrder.total, lang)}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {selectedOrder.items.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10"
                >
                  <div className="font-bold flex justify-between">
                    <span>{lang === 'ar' ? item.titleAr : item.titleEn}</span>
                    <span>{formatEGP(item.totalPrice, lang)}</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1 flex flex-wrap gap-2">
                    {Object.entries(item.specs).map(([k, v]) => (
                      <span key={k}>
                        {k}: <strong>{String(v)}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {selectedOrder.customerNotes && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs">
                <strong>{lang === 'ar' ? 'ملاحظات العميل:' : 'Customer notes:'}</strong>{' '}
                {selectedOrder.customerNotes}
              </div>
            )}

            <div className="flex justify-end">
              <button
                onClick={() => setInvoiceOrder(selectedOrder)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-extrabold"
              >
                <FileText className="w-4 h-4" />
                {lang === 'ar' ? 'عرض الفاتورة PDF' : 'View PDF Invoice'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <InvoiceModal
        order={invoiceOrder}
        onClose={() => setInvoiceOrder(null)}
        lang={lang}
        siteSettings={siteSettings}
      />
    </div>
  );
};
