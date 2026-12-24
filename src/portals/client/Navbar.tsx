import React, { useState } from 'react';
import {
  Globe,
  Menu,
  Moon,
  ShoppingCart,
  Sun,
  User as UserIcon,
  X,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';

interface NavbarProps {
  onOpenAuth: () => void;
  onOpenProfile: () => void;
  onSwitchPortal?: (portal: 'client' | 'manager' | 'admin') => void;
  showPortalSwitcher?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenAuth,
  onOpenProfile,
  onSwitchPortal,
  showPortalSwitcher = true,
}) => {
  const { lang, toggleLang, theme, toggleTheme } = useApp();
  const { user } = useAuth();
  const { totalCount, setIsOpen } = useCart();
  const { siteSettings } = useData();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: '#courses', ar: 'الكورسات', en: 'Courses' },
    { href: '#quote-3d', ar: 'طباعة 3D', en: '3D Print' },
    { href: '#quote-laser', ar: 'تقطيع الليزر', en: 'Laser Cut' },
    { href: '#projects', ar: 'مشاريع الطلاب', en: 'Projects' },
    { href: '#portfolio', ar: 'أعمالنا', en: 'Portfolio' },
    { href: '#verify', ar: 'الشهادات', en: 'Certificates' },
    { href: '#contact', ar: 'تواصل', en: 'Contact' },
  ];

  return (
    <header className="sticky top-0 z-40">
      {siteSettings.showAnnouncement && (
        <div className="bg-botrix-gradient text-white text-xs sm:text-sm font-bold py-2 px-4 text-center">
          {lang === 'ar' ? siteSettings.announcementAr : siteSettings.announcementEn}
        </div>
      )}

      <nav className="glass-card border-x-0 border-t-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between gap-3">
          <a href="#top" className="shrink-0">
            <BrandLogo size="sm" />
          </a>

          {/* Desktop Links */}
          <div className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="px-3 py-2 rounded-lg text-sm font-bold text-slate-600 dark:text-slate-200 hover:text-botrix-blue dark:hover:text-botrix-cyan hover:bg-slate-100 dark:hover:bg-white/5 transition whitespace-nowrap"
              >
                {lang === 'ar' ? link.ar : link.en}
              </a>
            ))}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Language Toggle */}
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-extrabold border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 hover:border-botrix-cyan/50 transition"
              title="Switch Language"
            >
              <Globe className="w-4 h-4 text-botrix-blue dark:text-botrix-cyan" />
              <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
            </button>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 hover:border-botrix-cyan/50 transition"
              title="Toggle Theme"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>

            {/* Cart */}
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="relative p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 hover:border-botrix-cyan/50 transition"
              title="Cart"
            >
              <ShoppingCart className="w-4 h-4 text-slate-700 dark:text-slate-100" />
              {totalCount > 0 && (
                <span className="absolute -top-1.5 -end-1.5 min-w-[20px] h-5 px-1 rounded-full bg-botrix-gradient text-white text-[11px] font-extrabold flex items-center justify-center shadow">
                  {totalCount}
                </span>
              )}
            </button>

            {/* User / Auth */}
            {user ? (
              <button
                type="button"
                onClick={onOpenProfile}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold bg-botrix-gradient text-white shadow-glow-sm hover:opacity-95 transition"
              >
                <UserIcon className="w-4 h-4" />
                <span className="hidden sm:inline max-w-[100px] truncate">{user.fullName}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold bg-botrix-gradient text-white shadow-glow-sm hover:opacity-95 transition whitespace-nowrap"
              >
                <UserIcon className="w-4 h-4" />
                <span>{lang === 'ar' ? 'دخول' : 'Sign In'}</span>
              </button>
            )}

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden px-4 pb-4 pt-2 border-t border-slate-200 dark:border-white/10 space-y-1">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2.5 rounded-lg text-sm font-bold hover:bg-slate-100 dark:hover:bg-white/5"
              >
                {lang === 'ar' ? link.ar : link.en}
              </a>
            ))}
            {showPortalSwitcher && onSwitchPortal && (
              <div className="pt-2 mt-2 border-t border-slate-200 dark:border-white/10 flex gap-2">
                <button
                  onClick={() => {
                    onSwitchPortal('manager');
                    setMobileOpen(false);
                  }}
                  className="flex-1 py-2 rounded-lg text-xs font-bold bg-purple-500/15 text-purple-600 dark:text-purple-300 border border-purple-500/30"
                >
                  Manager Portal
                </button>
                <button
                  onClick={() => {
                    onSwitchPortal('admin');
                    setMobileOpen(false);
                  }}
                  className="flex-1 py-2 rounded-lg text-xs font-bold bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30"
                >
                  Admin Portal
                </button>
              </div>
            )}
          </div>
        )}
      </nav>

      {/* Subtle Staff Portal Switcher Bar when in unified multi-portal mode */}
      {showPortalSwitcher && onSwitchPortal && (
        <div className="hidden lg:block bg-slate-900/95 text-slate-300 border-b border-white/10">
          <div className="max-w-7xl mx-auto px-6 h-8 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-botrix-cyan" />
              <span className="font-semibold">
                {lang === 'ar'
                  ? 'وضع المعاينة المتكامل للـ 3 مواقع:'
                  : 'Unified 3-Portal Mode:'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-botrix-cyan/20 text-botrix-cyan font-bold">
                {lang === 'ar' ? 'موقع العميل' : 'Client Store'}
              </span>
              <button
                onClick={() => onSwitchPortal('manager')}
                className="px-2 py-0.5 rounded hover:bg-purple-500/25 text-purple-300 font-bold transition"
              >
                {lang === 'ar' ? 'لوحة Manager' : 'Manager Portal'} →
              </button>
              <button
                onClick={() => onSwitchPortal('admin')}
                className="px-2 py-0.5 rounded hover:bg-amber-500/25 text-amber-300 font-bold transition"
              >
                {lang === 'ar' ? 'لوحة Admin' : 'Admin Portal'} →
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
