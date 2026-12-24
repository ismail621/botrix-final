import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  FileText,
  Globe,
  GraduationCap,
  Lock,
  LogOut,
  MessageSquare,
  Moon,
  Package,
  Plus,
  RotateCcw,
  Save,
  Send,
  Settings,
  ShieldAlert,
  Sliders,
  Sun,
  Trash2,
  Users,
} from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { InvoiceModal } from '../../components/InvoiceModal';
import { Modal } from '../../components/Modal';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import {
  formatDate,
  formatEGP,
  generateId,
  ORDER_STATUS_META,
} from '../../lib/format';
import type {
  Course,
  Material3D,
  MaterialLaser,
  Order,
  OrderStatus,
  PaymentStatus,
  PortalName,
  UserRole,
} from '../../types';

interface ManagerPortalProps {
  onSwitchPortal?: (portal: PortalName) => void;
  showPortalSwitcher?: boolean;
}

type ManagerTab =
  | 'overview'
  | 'orders'
  | 'courses'
  | 'pricing'
  | 'messages'
  | 'settings'
  | 'team';

export const ManagerPortal: React.FC<ManagerPortalProps> = ({
  onSwitchPortal,
  showPortalSwitcher = true,
}) => {
  const { lang, toggleLang, theme, toggleTheme, notify } = useApp();
  const { user, signIn, signOut, isDemoMode, demoQuickLogin } = useAuth();
  const data = useData();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [tab, setTab] = useState<ManagerTab>('overview');
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [activeTicketId, setActiveTicketId] = useState(data.tickets[0]?.id || '');
  const [replyText, setReplyText] = useState('');

  // Editable Pricing & Site Settings local copies
  const [pricingDraft, setPricingDraft] = useState(data.pricingSettings);
  const [siteDraft, setSiteDraft] = useState(data.siteSettings);

  // Quick Add Promo / Cert
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoPercent, setNewPromoPercent] = useState(10);
  const [newCertStudent, setNewCertStudent] = useState('');
  const [newCertCode, setNewCertCode] = useState('BTX-2026-');
  const [newCertCourse, setNewCertCourse] = useState('');

  const isManager = user && user.role === 'manager';

  const stats = useMemo(() => {
    const revenue = data.orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((s, o) => s + o.total, 0);
    const pendingOrders = data.orders.filter((o) => o.status === 'pending').length;
    const activeProd = data.orders.filter((o) =>
      ['reviewing', 'in_production', 'quality_check'].includes(o.status)
    ).length;
    const openTickets = data.tickets.filter((t) => t.status === 'open').length;
    return { revenue, pendingOrders, activeProd, openTickets };
  }, [data.orders, data.tickets]);

  const activeTicket = data.tickets.find((t) => t.id === activeTicketId) || data.tickets[0] || null;

  if (!isManager) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-botrix-navy flex items-center justify-center p-4">
        <div className="w-full max-w-md glass-card rounded-3xl p-8 space-y-5 shadow-2xl">
          <div className="text-center space-y-2">
            <BrandLogo size="md" subtitle="MANAGER COMMAND CENTER" />
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/15 text-purple-600 dark:text-purple-300 border border-purple-500/30 text-xs font-extrabold">
              <Lock className="w-3.5 h-3.5" />
              <span>
                {lang === 'ar'
                  ? 'صلاحية كاملة للتحكم في الموقع والأسعار والكورسات'
                  : 'Full Control: Orders, Courses, Materials & Settings'}
              </span>
            </div>
          </div>

          {user && user.role !== 'manager' && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'هذا القسم متاح فقط لحساب الـ Manager.'
                  : 'This portal requires a Manager account.'}
              </span>
            </div>
          )}

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setAuthError('');
              const res = await signIn(email, password);
              if (!res.ok) setAuthError(res.error || 'Login failed');
            }}
            className="space-y-3"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="manager@botrix.com"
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
              className="w-full py-3 rounded-xl bg-botrix-gradient text-white font-extrabold text-sm shadow-glow"
            >
              {lang === 'ar' ? 'دخول لوحة الـ Manager' : 'Sign In as Manager'}
            </button>
          </form>

          {isDemoMode && (
            <button
              type="button"
              onClick={() => demoQuickLogin('manager')}
              className="w-full py-2.5 rounded-xl bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30 text-xs font-extrabold hover:bg-purple-500/25 transition"
            >
              {lang === 'ar'
                ? 'دخول تجريبي سريع كـ Manager (manager@botrix.com)'
                : 'Quick Demo Login as Manager'}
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

  const navTabs: Array<{ id: ManagerTab; icon: React.ElementType; ar: string; en: string }> = [
    { id: 'overview', icon: BarChart3, ar: 'نظرة عامة', en: 'Overview' },
    { id: 'orders', icon: Package, ar: `الطلبات (${data.orders.length})`, en: `Orders (${data.orders.length})` },
    { id: 'courses', icon: GraduationCap, ar: 'الكورسات', en: 'Courses' },
    { id: 'pricing', icon: Sliders, ar: 'أسعار الخامات والماكينات', en: '3D & Laser Pricing' },
    { id: 'messages', icon: MessageSquare, ar: `الرسائل (${stats.openTickets})`, en: `Messages (${stats.openTickets})` },
    { id: 'settings', icon: Settings, ar: 'المحتوى والإعدادات', en: 'Site & Promos' },
    { id: 'team', icon: Users, ar: 'الفريق والسجل', en: 'Team & Logs' },
  ];

  const handleNewCourse = () => {
    setEditingCourse({
      id: generateId('crs'),
      titleAr: '',
      titleEn: '',
      category: 'electronics',
      levelAr: 'مبتدئ',
      levelEn: 'Beginner',
      durationHours: 24,
      sessionsCount: 8,
      price: 1500,
      descriptionAr: '',
      descriptionEn: '',
      syllabusAr: ['المقدمة والأساسيات'],
      syllabusEn: ['Introduction & fundamentals'],
      isActive: true,
      isFeatured: false,
      seatsAvailable: 15,
    });
  };

  const handleSave3DMat = async (mat: Material3D) => {
    await data.upsertMaterial3D(mat, user);
    notify(
      lang === 'ar'
        ? `تم تحديث خامة ${mat.name} — الأسعار اتغيرت فوراً عند العميل!`
        : `${mat.name} updated — live on Client quoter!`
    );
  };

  const handleSaveLaserMat = async (mat: MaterialLaser) => {
    await data.upsertMaterialLaser(mat, user);
    notify(
      lang === 'ar'
        ? `تم تحديث خامة ${mat.nameEn} فوراً!`
        : `${mat.nameEn} updated live!`
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-botrix-navy text-slate-900 dark:text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 glass-card border-x-0 border-t-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" subtitle="MANAGER PANEL" />
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-500/15 text-purple-600 dark:text-purple-300 border border-purple-500/30 text-[11px] font-extrabold">
              {data.isLiveSupabase ? 'LIVE SUPABASE' : 'DEMO LIVE SYNC'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {showPortalSwitcher && onSwitchPortal && (
              <div className="hidden md:flex items-center gap-1.5 text-[11px]">
                <button
                  onClick={() => onSwitchPortal('client')}
                  className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-bold"
                >
                  {lang === 'ar' ? 'موقع العميل' : 'Client Store'}
                </button>
                <button
                  onClick={() => onSwitchPortal('admin')}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold"
                >
                  Admin
                </button>
              </div>
            )}
            <button
              onClick={toggleLang}
              className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-extrabold inline-flex items-center gap-1"
            >
              <Globe className="w-3.5 h-3.5 text-botrix-cyan" />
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
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid lg:grid-cols-12 gap-6">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 space-y-2">
          <div className="glass-card rounded-3xl p-3 space-y-1 lg:sticky lg:top-24">
            {navTabs.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    setTab(t.id);
                    if (t.id === 'pricing') setPricingDraft(data.pricingSettings);
                    if (t.id === 'settings') setSiteDraft(data.siteSettings);
                  }}
                  className={`w-full flex items-center gap-2.5 px-4 py-3 rounded-2xl text-sm font-extrabold transition ${
                    tab === t.id
                      ? 'bg-botrix-gradient text-white shadow-glow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{lang === 'ar' ? t.ar : t.en}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="lg:col-span-9 space-y-6">
          {/* 1. OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="glass-card rounded-2xl p-5">
                  <div className="text-xs font-bold text-slate-500">
                    {lang === 'ar' ? 'إجمالي الإيرادات' : 'Total Revenue'}
                  </div>
                  <div className="text-2xl font-black text-botrix-gradient mt-1">
                    {formatEGP(stats.revenue, lang)}
                  </div>
                </div>
                <div className="glass-card rounded-2xl p-5">
                  <div className="text-xs font-bold text-slate-500">
                    {lang === 'ar' ? 'طلبات جديدة' : 'Pending Orders'}
                  </div>
                  <div className="text-2xl font-black text-amber-500 mt-1">
                    {stats.pendingOrders}
                  </div>
                </div>
                <div className="glass-card rounded-2xl p-5">
                  <div className="text-xs font-bold text-slate-500">
                    {lang === 'ar' ? 'قيد التنفيذ بالورشة' : 'In Workshop'}
                  </div>
                  <div className="text-2xl font-black text-botrix-cyan mt-1">
                    {stats.activeProd}
                  </div>
                </div>
                <div className="glass-card rounded-2xl p-5">
                  <div className="text-xs font-bold text-slate-500">
                    {lang === 'ar' ? 'رسائل مفتوحة' : 'Open Tickets'}
                  </div>
                  <div className="text-2xl font-black text-rose-500 mt-1">
                    {stats.openTickets}
                  </div>
                </div>
              </div>

              <div className="glass-card rounded-3xl p-6 space-y-4">
                <h3 className="font-black text-lg">
                  {lang === 'ar' ? 'توزيع الطلبات حسب المرحلة' : 'Orders by Stage'}
                </h3>
                <div className="space-y-3">
                  {(['pending', 'reviewing', 'in_production', 'quality_check', 'ready', 'completed'] as OrderStatus[]).map(
                    (st) => {
                      const count = data.orders.filter((o) => o.status === st).length;
                      const pct = data.orders.length ? (count / data.orders.length) * 100 : 0;
                      return (
                        <div key={st} className="space-y-1">
                          <div className="flex justify-between text-xs font-bold">
                            <span>
                              {lang === 'ar' ? ORDER_STATUS_META[st].ar : ORDER_STATUS_META[st].en}
                            </span>
                            <span>{count}</span>
                          </div>
                          <div className="h-2.5 rounded-full bg-slate-100 dark:bg-white/5 overflow-hidden">
                            <div
                              className="h-full bg-botrix-gradient rounded-full transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. ORDERS MANAGEMENT */}
          {tab === 'orders' && (
            <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
              <h2 className="text-xl font-black">
                {lang === 'ar' ? 'إدارة الطلبات الكاملة' : 'Full Orders Management'}
              </h2>
              <div className="space-y-4">
                {data.orders.map((order) => (
                  <div
                    key={order.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-base" dir="ltr">
                            {order.orderNumber}
                          </span>
                          <OrderStatusBadge status={order.status} lang={lang} />
                          <PaymentStatusBadge status={order.paymentStatus} lang={lang} />
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {order.customerName} · {order.customerPhone} ·{' '}
                          {formatDate(order.createdAt, lang)}
                        </div>
                      </div>
                      <div className="text-xl font-black text-botrix-gradient">
                        {formatEGP(order.total, lang)}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs">
                      {order.items.map((item) => (
                        <span
                          key={item.id}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-botrix-card border border-slate-200 dark:border-white/10 font-bold"
                        >
                          {item.quantity}× {lang === 'ar' ? item.titleAr : item.titleEn}
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
                      <select
                        value={order.status}
                        onChange={async (e) => {
                          await data.updateOrderStatus(order.id, e.target.value as OrderStatus, user);
                          notify(lang === 'ar' ? 'تم تحديث حالة الطلب' : 'Order status updated');
                        }}
                        className="px-3 py-2 rounded-xl bg-white dark:bg-botrix-card border border-slate-200 dark:border-white/10 text-xs font-bold"
                      >
                        {Object.entries(ORDER_STATUS_META).map(([k, v]) => (
                          <option key={k} value={k}>
                            {lang === 'ar' ? v.ar : v.en}
                          </option>
                        ))}
                      </select>

                      <select
                        value={order.paymentStatus}
                        onChange={async (e) => {
                          await data.updatePaymentStatus(
                            order.id,
                            e.target.value as PaymentStatus,
                            user
                          );
                          notify(lang === 'ar' ? 'تم تحديث حالة الدفع' : 'Payment updated');
                        }}
                        className="px-3 py-2 rounded-xl bg-white dark:bg-botrix-card border border-slate-200 dark:border-white/10 text-xs font-bold"
                      >
                        <option value="unpaid">{lang === 'ar' ? 'غير مدفوع' : 'Unpaid'}</option>
                        <option value="deposit_paid">{lang === 'ar' ? 'تم دفع العربون' : 'Deposit Paid'}</option>
                        <option value="paid">{lang === 'ar' ? 'مدفوع بالكامل' : 'Paid'}</option>
                        <option value="refunded">{lang === 'ar' ? 'مُسترد' : 'Refunded'}</option>
                      </select>

                      <button
                        onClick={() => setInvoiceOrder(order)}
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-bold inline-flex items-center gap-1"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        PDF
                      </button>

                      <button
                        onClick={async () => {
                          await data.deleteOrder(order.id, user);
                          notify(lang === 'ar' ? 'تم حذف الطلب' : 'Order deleted', 'info');
                        }}
                        className="ms-auto p-2 rounded-xl text-rose-500 hover:bg-rose-500/15"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. COURSES CRUD */}
          {tab === 'courses' && (
            <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-black">
                    {lang === 'ar' ? 'إدارة الكورسات' : 'Courses Management'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {lang === 'ar'
                      ? 'أي إضافة أو تعديل بيظهر فوراً في موقع العميل بدون لمس الكود.'
                      : 'Changes sync immediately to the Client storefront.'}
                  </p>
                </div>
                <button
                  onClick={handleNewCourse}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-botrix-gradient text-white text-xs font-extrabold shadow-glow-sm"
                >
                  <Plus className="w-4 h-4" />
                  {lang === 'ar' ? 'إضافة كورس' : 'Add Course'}
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                {data.courses.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-2.5"
                  >
                    <div className="flex justify-between gap-2">
                      <span className="px-2 py-0.5 rounded bg-botrix-cyan/15 text-botrix-blue dark:text-botrix-cyan text-[10px] font-extrabold uppercase">
                        {c.category}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          c.isActive
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : 'bg-slate-500/20 text-slate-400'
                        }`}
                      >
                        {c.isActive ? (lang === 'ar' ? 'مفعل' : 'Active') : (lang === 'ar' ? 'مخفي' : 'Hidden')}
                      </span>
                    </div>
                    <h4 className="font-extrabold text-sm">
                      {lang === 'ar' ? c.titleAr : c.titleEn}
                    </h4>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-white/10">
                      <span className="font-black text-botrix-gradient">
                        {formatEGP(c.price, lang)}
                      </span>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => setEditingCourse(c)}
                          className="px-3 py-1.5 rounded-lg bg-white dark:bg-botrix-card border border-slate-200 dark:border-white/10 text-xs font-bold"
                        >
                          {lang === 'ar' ? 'تعديل' : 'Edit'}
                        </button>
                        <button
                          onClick={async () => {
                            await data.deleteCourse(c.id, user);
                            notify(lang === 'ar' ? 'تم حذف الكورس' : 'Course deleted', 'info');
                          }}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/15"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. PRICING ENGINE (3D & LASER) */}
          {tab === 'pricing' && (
            <div className="space-y-6">
              {/* 3D Materials */}
              <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-black">
                    {lang === 'ar'
                      ? 'أسعار خامات الطباعة 3D (ج.م / جرام)'
                      : '3D Printing Materials (EGP / gram)'}
                  </h2>
                  <button
                    onClick={() =>
                      handleSave3DMat({
                        id: generateId('mat3d'),
                        name: 'NEW-MAT',
                        nameAr: 'خامة جديدة',
                        densityGCm3: 1.24,
                        pricePerGram: 2.0,
                        colors: ['#00D4FF', '#111827'],
                        descriptionAr: 'وصف الخامة',
                        descriptionEn: 'Material description',
                        isActive: true,
                        sortOrder: data.materials3D.length + 1,
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-botrix-cyan/15 text-botrix-blue dark:text-botrix-cyan text-xs font-extrabold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {lang === 'ar' ? 'خامة 3D' : 'Add Material'}
                  </button>
                </div>

                <div className="space-y-3">
                  {data.materials3D.map((mat) => (
                    <div
                      key={mat.id}
                      className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 grid sm:grid-cols-12 gap-3 items-center"
                    >
                      <input
                        defaultValue={mat.name}
                        onBlur={(e) => handleSave3DMat({ ...mat, name: e.target.value })}
                        className="sm:col-span-3 px-3 py-2 rounded-lg bg-white dark:bg-botrix-card border border-slate-200 dark:border-white/10 text-xs font-bold"
                      />
                      <label className="sm:col-span-3 text-[11px] font-bold flex items-center gap-1.5">
                        <span className="text-slate-500 whitespace-nowrap">
                          {lang === 'ar' ? 'سعر/جم:' : 'EGP/g:'}
                        </span>
                        <input
                          type="number"
                          step="0.1"
                          defaultValue={mat.pricePerGram}
                          onBlur={(e) =>
                            handleSave3DMat({
                              ...mat,
                              pricePerGram: Number(e.target.value) || mat.pricePerGram,
                            })
                          }
                          className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-botrix-card border border-botrix-cyan/40 text-xs font-black text-botrix-blue dark:text-botrix-cyan"
                        />
                      </label>
                      <label className="sm:col-span-3 text-[11px] font-bold flex items-center gap-1.5">
                        <span className="text-slate-500 whitespace-nowrap">
                          {lang === 'ar' ? 'الكثافة:' : 'Density:'}
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          defaultValue={mat.densityGCm3}
                          onBlur={(e) =>
                            handleSave3DMat({
                              ...mat,
                              densityGCm3: Number(e.target.value) || mat.densityGCm3,
                            })
                          }
                          className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-botrix-card border border-slate-200 dark:border-white/10 text-xs font-bold"
                        />
                      </label>
                      <div className="sm:col-span-3 flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleSave3DMat({ ...mat, isActive: !mat.isActive })}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${
                            mat.isActive
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : 'bg-slate-400/20 text-slate-400'
                          }`}
                        >
                          {mat.isActive ? 'ON' : 'OFF'}
                        </button>
                        <button
                          onClick={() => data.deleteMaterial3D(mat.id, user)}
                          className="p-1.5 text-rose-500 hover:bg-rose-500/15 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Laser Materials */}
              <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
                <h2 className="text-lg font-black">
                  {lang === 'ar'
                    ? 'أسعار خامات تقطيع الليزر (ج.م / دقيقة)'
                    : 'Laser Cutting Materials (EGP / min)'}
                </h2>
                <div className="space-y-3">
                  {data.materialsLaser.map((mat) => (
                    <div
                      key={mat.id}
                      className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 grid sm:grid-cols-12 gap-3 items-center"
                    >
                      <div className="sm:col-span-4 text-xs font-extrabold">
                        {lang === 'ar' ? mat.nameAr : mat.nameEn}
                      </div>
                      <label className="sm:col-span-3 text-[11px] font-bold flex items-center gap-1.5">
                        <span className="text-slate-500 whitespace-nowrap">
                          {lang === 'ar' ? 'ج/دقيقة:' : 'EGP/m:'}
                        </span>
                        <input
                          type="number"
                          step="0.5"
                          defaultValue={mat.pricePerMinute}
                          onBlur={(e) =>
                            handleSaveLaserMat({
                              ...mat,
                              pricePerMinute: Number(e.target.value) || mat.pricePerMinute,
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-botrix-card border border-botrix-purple/40 text-xs font-black text-botrix-purple"
                        />
                      </label>
                      <label className="sm:col-span-3 text-[11px] font-bold flex items-center gap-1.5">
                        <span className="text-slate-500 whitespace-nowrap">
                          {lang === 'ar' ? 'خامة/سم²:' : 'Sheet/cm²:'}
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          defaultValue={mat.materialCostPerCm2}
                          onBlur={(e) =>
                            handleSaveLaserMat({
                              ...mat,
                              materialCostPerCm2: Number(e.target.value) || mat.materialCostPerCm2,
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-botrix-card border border-slate-200 dark:border-white/10 text-xs font-bold"
                        />
                      </label>
                      <div className="sm:col-span-2 flex justify-end gap-1.5">
                        <button
                          onClick={() => handleSaveLaserMat({ ...mat, isActive: !mat.isActive })}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                            mat.isActive
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : 'bg-slate-400/20 text-slate-400'
                          }`}
                        >
                          {mat.isActive ? 'ON' : 'OFF'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Global Machine & Fee Settings */}
              <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
                <h2 className="text-lg font-black">
                  {lang === 'ar'
                    ? 'إعدادات الماكينات والرسوم الثابتة'
                    : 'Global Machine Volumes & Fees'}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  {(
                    [
                      ['setupFee3D', lang === 'ar' ? 'رسوم تجهيز 3D' : '3D Setup Fee'],
                      ['minOrder3D', lang === 'ar' ? 'أقل طلب 3D' : '3D Min Order'],
                      ['machineCostPerHour', lang === 'ar' ? 'تشغيل/ساعة 3D' : '3D Machine/hr'],
                      ['printerMaxXMm', 'Printer Max X (mm)'],
                      ['printerMaxYMm', 'Printer Max Y (mm)'],
                      ['printerMaxZMm', 'Printer Max Z (mm)'],
                      ['setupFeeLaser', lang === 'ar' ? 'رسوم تجهيز الليزر' : 'Laser Setup Fee'],
                      ['minOrderLaser', lang === 'ar' ? 'أقل طلب ليزر' : 'Laser Min Order'],
                      ['depositPercent', lang === 'ar' ? 'نسبة العربون %' : 'Deposit %'],
                    ] as Array<[keyof typeof pricingDraft, string]>
                  ).map(([key, label]) => (
                    <label key={key} className="space-y-1">
                      <span className="font-bold text-slate-500">{label}</span>
                      <input
                        type="number"
                        value={pricingDraft[key]}
                        onChange={(e) =>
                          setPricingDraft((p) => ({ ...p, [key]: Number(e.target.value) || 0 }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 font-bold"
                      />
                    </label>
                  ))}
                </div>
                <button
                  onClick={async () => {
                    await data.updatePricingSettings(pricingDraft, user);
                    notify(
                      lang === 'ar'
                        ? 'تم حفظ إعدادات التسعير وتحديث الموقع فوراً!'
                        : 'Pricing settings saved live!'
                    );
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-botrix-gradient text-white text-xs font-extrabold shadow-glow-sm"
                >
                  <Save className="w-4 h-4" />
                  {lang === 'ar' ? 'حفظ إعدادات التسعير' : 'Save Pricing Engine'}
                </button>
              </div>
            </div>
          )}

          {/* 5. MESSAGES INBOX */}
          {tab === 'messages' && (
            <div className="grid md:grid-cols-12 gap-4">
              <div className="md:col-span-4 glass-card rounded-3xl p-4 space-y-2 max-h-[560px] overflow-y-auto">
                {data.tickets.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setActiveTicketId(t.id)}
                    className={`w-full text-start p-3 rounded-2xl border transition ${
                      activeTicket?.id === t.id
                        ? 'border-botrix-cyan bg-botrix-cyan/10'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    <div className="text-[11px] font-bold text-botrix-cyan flex justify-between">
                      <span>{t.ticketNumber}</span>
                      <span>{t.status}</span>
                    </div>
                    <div className="font-extrabold text-sm truncate">{t.customerName}</div>
                    <div className="text-xs text-slate-500 truncate">{t.subject}</div>
                  </button>
                ))}
              </div>
              <div className="md:col-span-8 glass-card rounded-3xl p-5 flex flex-col min-h-[480px]">
                {activeTicket && (
                  <>
                    <div className="pb-3 border-b border-slate-200 dark:border-white/10">
                      <div className="text-xs font-bold text-botrix-cyan">
                        {activeTicket.ticketNumber}
                      </div>
                      <h3 className="font-black text-base">{activeTicket.subject}</h3>
                    </div>
                    <div className="flex-1 overflow-y-auto py-4 space-y-2.5">
                      {activeTicket.messages.map((m) => (
                        <div
                          key={m.id}
                          className={`p-3 rounded-2xl text-xs max-w-[85%] ${
                            m.senderRole === 'client'
                              ? 'bg-slate-100 dark:bg-white/5 me-auto'
                              : 'bg-botrix-purple/15 border border-botrix-purple/30 ms-auto'
                          }`}
                        >
                          <div className="font-bold mb-1">{m.senderName}</div>
                          <p className="whitespace-pre-line">{m.body}</p>
                        </div>
                      ))}
                    </div>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!replyText.trim()) return;
                        await data.replyToTicket(activeTicket.id, {
                          senderId: user.id,
                          senderName: user.fullName,
                          senderRole: 'manager',
                          body: replyText.trim(),
                        });
                        setReplyText('');
                        notify(lang === 'ar' ? 'تم إرسال الرد' : 'Reply sent');
                      }}
                      className="flex gap-2 pt-3 border-t border-slate-200 dark:border-white/10"
                    >
                      <input
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={lang === 'ar' ? 'اكتب ردك...' : 'Reply...'}
                        className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2.5 rounded-xl bg-botrix-gradient text-white"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </>
                )}
              </div>
            </div>
          )}

          {/* 6. SITE CONTENT, PROMOS & CERTIFICATES */}
          {tab === 'settings' && (
            <div className="space-y-6">
              <div className="glass-card rounded-3xl p-6 space-y-4">
                <h2 className="text-lg font-black">
                  {lang === 'ar'
                    ? 'التحكم في نصوص الموقع وبيانات التواصل'
                    : 'Site Content & Contact Info'}
                </h2>
                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="font-bold text-slate-500">Hero Title (AR)</span>
                    <input
                      value={siteDraft.heroTitleAr}
                      onChange={(e) => setSiteDraft((p) => ({ ...p, heroTitleAr: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-500">Hero Title (EN)</span>
                    <input
                      value={siteDraft.heroTitleEn}
                      onChange={(e) => setSiteDraft((p) => ({ ...p, heroTitleEn: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-500">WhatsApp</span>
                    <input
                      value={siteDraft.whatsapp}
                      onChange={(e) => setSiteDraft((p) => ({ ...p, whatsapp: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-500">Facebook URL</span>
                    <input
                      value={siteDraft.facebookUrl}
                      onChange={(e) => setSiteDraft((p) => ({ ...p, facebookUrl: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-500">InstaPay Handle</span>
                    <input
                      value={siteDraft.instapayHandle}
                      onChange={(e) =>
                        setSiteDraft((p) => ({ ...p, instapayHandle: e.target.value }))
                      }
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-500">Vodafone Cash</span>
                    <input
                      value={siteDraft.vodafoneCash}
                      onChange={(e) =>
                        setSiteDraft((p) => ({ ...p, vodafoneCash: e.target.value }))
                      }
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10"
                    />
                  </label>
                  <label className="sm:col-span-2 space-y-1">
                    <span className="font-bold text-slate-500">Announcement Banner (AR)</span>
                    <input
                      value={siteDraft.announcementAr}
                      onChange={(e) =>
                        setSiteDraft((p) => ({ ...p, announcementAr: e.target.value }))
                      }
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10"
                    />
                  </label>
                </div>
                <button
                  onClick={async () => {
                    await data.updateSiteSettings(siteDraft, user);
                    notify(lang === 'ar' ? 'تم حفظ محتوى الموقع!' : 'Site content saved!');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-botrix-gradient text-white text-xs font-extrabold"
                >
                  <Save className="w-4 h-4" />
                  {lang === 'ar' ? 'حفظ التغييرات' : 'Save Changes'}
                </button>
              </div>

              {/* Promo Codes & Certificates */}
              <div className="grid md:grid-cols-2 gap-5">
                <div className="glass-card rounded-3xl p-5 space-y-3">
                  <h3 className="font-black text-base">
                    {lang === 'ar' ? 'أكواد الخصم' : 'Promo Codes'}
                  </h3>
                  <div className="flex gap-2">
                    <input
                      value={newPromoCode}
                      onChange={(e) => setNewPromoCode(e.target.value)}
                      placeholder="CODE"
                      className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs uppercase"
                    />
                    <input
                      type="number"
                      value={newPromoPercent}
                      onChange={(e) => setNewPromoPercent(Number(e.target.value) || 5)}
                      className="w-16 px-2 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs"
                    />
                    <button
                      onClick={async () => {
                        if (!newPromoCode.trim()) return;
                        await data.upsertPromoCode(
                          {
                            id: generateId('prm'),
                            code: newPromoCode.trim().toUpperCase(),
                            discountPercent: newPromoPercent,
                            minOrder: 0,
                            isActive: true,
                          },
                          user
                        );
                        setNewPromoCode('');
                        notify(lang === 'ar' ? 'تم إضافة الكود' : 'Promo added');
                      }}
                      className="px-3 rounded-xl bg-botrix-gradient text-white text-xs font-bold"
                    >
                      +
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {data.promoCodes.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 text-xs font-bold"
                      >
                        <span>
                          {p.code} (-{p.discountPercent}%)
                        </span>
                        <button
                          onClick={() => data.deletePromoCode(p.id, user)}
                          className="text-rose-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="glass-card rounded-3xl p-5 space-y-3">
                  <h3 className="font-black text-base">
                    {lang === 'ar' ? 'إصدار شهادات الطلاب' : 'Issue Certificates'}
                  </h3>
                  <div className="space-y-2">
                    <input
                      value={newCertCode}
                      onChange={(e) => setNewCertCode(e.target.value)}
                      placeholder="BTX-2026-003"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs"
                    />
                    <input
                      value={newCertStudent}
                      onChange={(e) => setNewCertStudent(e.target.value)}
                      placeholder={lang === 'ar' ? 'اسم الطالب' : 'Student Name'}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs"
                    />
                    <div className="flex gap-2">
                      <input
                        value={newCertCourse}
                        onChange={(e) => setNewCertCourse(e.target.value)}
                        placeholder={lang === 'ar' ? 'اسم الكورس' : 'Course Title'}
                        className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs"
                      />
                      <button
                        onClick={async () => {
                          if (!newCertStudent.trim() || !newCertCode.trim()) return;
                          await data.upsertCertificate(
                            {
                              id: generateId('crt'),
                              code: newCertCode.trim().toUpperCase(),
                              studentName: newCertStudent.trim(),
                              courseTitleAr: newCertCourse || 'Botrix Track',
                              courseTitleEn: newCertCourse || 'Botrix Track',
                              issuedAt: new Date().toISOString().slice(0, 10),
                              grade: 'A+',
                              isValid: true,
                            },
                            user
                          );
                          setNewCertStudent('');
                          setNewCertCode('BTX-2026-');
                          notify(lang === 'ar' ? 'تم إصدار الشهادة!' : 'Certificate issued!');
                        }}
                        className="px-3 rounded-xl bg-botrix-gradient text-white text-xs font-bold"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 7. TEAM & AUDIT LOGS */}
          {tab === 'team' && (
            <div className="space-y-6">
              <div className="glass-card rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-black">
                    {lang === 'ar' ? 'المستخدمون والصلاحيات' : 'Users & Roles'}
                  </h2>
                  {isDemoMode && (
                    <button
                      onClick={() => {
                        data.resetDemoData();
                        notify(lang === 'ar' ? 'تمت إعادة ضبط بيانات التجربة' : 'Demo data reset', 'info');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-white/10 text-xs font-bold"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset Demo
                    </button>
                  )}
                </div>
                <div className="space-y-2">
                  {data.users.map((u) => (
                    <div
                      key={u.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10"
                    >
                      <div>
                        <div className="font-bold text-sm">{u.fullName}</div>
                        <div className="text-xs text-slate-500">{u.email}</div>
                      </div>
                      <select
                        value={u.role}
                        onChange={(e) => data.updateUserRole(u.id, e.target.value as UserRole, user)}
                        className="px-3 py-1.5 rounded-lg bg-white dark:bg-botrix-card border border-slate-200 dark:border-white/10 text-xs font-bold"
                      >
                        <option value="client">Client</option>
                        <option value="admin">Admin (Orders + Chat Only)</option>
                        <option value="manager">Manager (Full Access)</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-card rounded-3xl p-6 space-y-3">
                <h3 className="text-lg font-black">
                  {lang === 'ar' ? 'سجل التعديلات (Audit Log)' : 'Activity Audit Log'}
                </h3>
                <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
                  {data.auditLogs.map((l) => (
                    <div
                      key={l.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-white/5"
                    >
                      <div>
                        <span className="font-extrabold text-botrix-cyan">{l.action}</span> ·{' '}
                        <span className="font-bold">{l.entity}</span> — {l.details}
                      </div>
                      <span className="text-slate-400">
                        {l.actorName} · {formatDate(l.createdAt, lang)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Course Edit Modal */}
      <Modal
        open={Boolean(editingCourse)}
        onClose={() => setEditingCourse(null)}
        title={lang === 'ar' ? 'إضافة / تعديل كورس' : 'Add / Edit Course'}
      >
        {editingCourse && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await data.upsertCourse(editingCourse, user);
              setEditingCourse(null);
              notify(lang === 'ar' ? 'تم حفظ الكورس فوراً!' : 'Course saved live!');
            }}
            className="space-y-3 text-xs"
          >
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                required
                value={editingCourse.titleAr}
                onChange={(e) => setEditingCourse({ ...editingCourse, titleAr: e.target.value })}
                placeholder="العنوان بالعربي"
                className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10"
              />
              <input
                required
                value={editingCourse.titleEn}
                onChange={(e) => setEditingCourse({ ...editingCourse, titleEn: e.target.value })}
                placeholder="Title in English"
                className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <select
                value={editingCourse.category}
                onChange={(e) =>
                  setEditingCourse({
                    ...editingCourse,
                    category: e.target.value as Course['category'],
                  })
                }
                className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-botrix-card border border-slate-200 dark:border-white/10 font-bold"
              >
                <option value="electronics">Electronics</option>
                <option value="arduino">Arduino</option>
                <option value="ugv">UGV</option>
                <option value="robotics">Robotics</option>
                <option value="ai">AI</option>
              </select>
              <input
                type="number"
                value={editingCourse.price}
                onChange={(e) =>
                  setEditingCourse({ ...editingCourse, price: Number(e.target.value) || 0 })
                }
                placeholder="Price EGP"
                className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 font-bold"
              />
              <input
                type="number"
                value={editingCourse.durationHours}
                onChange={(e) =>
                  setEditingCourse({
                    ...editingCourse,
                    durationHours: Number(e.target.value) || 1,
                  })
                }
                placeholder="Hours"
                className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 font-bold"
              />
            </div>
            <textarea
              rows={2}
              value={editingCourse.descriptionAr}
              onChange={(e) =>
                setEditingCourse({ ...editingCourse, descriptionAr: e.target.value })
              }
              placeholder="الوصف بالعربي"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10"
            />
            <textarea
              rows={2}
              value={editingCourse.descriptionEn}
              onChange={(e) =>
                setEditingCourse({ ...editingCourse, descriptionEn: e.target.value })
              }
              placeholder="Description in English"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10"
            />
            <label className="flex items-center gap-2 font-bold">
              <input
                type="checkbox"
                checked={editingCourse.isActive}
                onChange={(e) =>
                  setEditingCourse({ ...editingCourse, isActive: e.target.checked })
                }
              />
              {lang === 'ar' ? 'ظاهر في موقع العميل' : 'Visible on storefront'}
            </label>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-botrix-gradient text-white font-extrabold text-sm"
            >
              {lang === 'ar' ? 'حفظ الكورس' : 'Save Course'}
            </button>
          </form>
        )}
      </Modal>

      <InvoiceModal
        order={invoiceOrder}
        onClose={() => setInvoiceOrder(null)}
        lang={lang}
        siteSettings={data.siteSettings}
      />
    </div>
  );
};
