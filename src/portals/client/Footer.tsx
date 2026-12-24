import React from 'react';
import { Facebook, MessageCircle } from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { useApp } from '../../context/AppContext';
import { useData } from '../../context/DataContext';
import { buildWhatsAppLink } from '../../lib/format';

export const Footer: React.FC = () => {
  const { lang } = useApp();
  const { siteSettings } = useData();

  return (
    <footer className="border-t border-slate-200 dark:border-white/10 bg-white/70 dark:bg-botrix-surface/70 mt-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center md:text-start">
          <BrandLogo size="sm" />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            © {new Date().getFullYear()} {siteSettings.brandName} —{' '}
            {lang === 'ar' ? 'جميع الحقوق محفوظة' : 'All Rights Reserved'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-bold text-slate-600 dark:text-slate-300">
          <a href="#courses" className="hover:text-botrix-cyan">
            {lang === 'ar' ? 'الكورسات' : 'Courses'}
          </a>
          <a href="#quote-3d" className="hover:text-botrix-cyan">
            {lang === 'ar' ? 'طباعة 3D' : '3D Printing'}
          </a>
          <a href="#quote-laser" className="hover:text-botrix-cyan">
            {lang === 'ar' ? 'الليزر' : 'Laser Cutting'}
          </a>
          <a href="#projects" className="hover:text-botrix-cyan">
            {lang === 'ar' ? 'مشاريع الطلاب' : 'Projects'}
          </a>
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href={buildWhatsAppLink(siteSettings.whatsapp)}
            target="_blank"
            rel="noreferrer"
            className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25 transition"
            aria-label="WhatsApp"
          >
            <MessageCircle className="w-4 h-4" />
          </a>
          <a
            href={siteSettings.facebookUrl}
            target="_blank"
            rel="noreferrer"
            className="p-2.5 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 hover:bg-blue-500/25 transition"
            aria-label="Facebook"
          >
            <Facebook className="w-4 h-4" />
          </a>
        </div>
      </div>
    </footer>
  );
};
