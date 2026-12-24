import React from 'react';
import { MessageCircle } from 'lucide-react';
import { buildWhatsAppLink } from '../lib/format';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';

export const FloatingWhatsApp: React.FC = () => {
  const { lang } = useApp();
  const { siteSettings } = useData();
  const message =
    lang === 'ar'
      ? 'السلام عليكم، عايز أستفسر عن خدمات Botrix'
      : 'Hello, I would like to inquire about Botrix services';

  return (
    <a
      href={buildWhatsAppLink(siteSettings.whatsapp, message)}
      target="_blank"
      rel="noreferrer"
      aria-label="WhatsApp"
      className="fixed bottom-5 end-5 z-40 group flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-3 rounded-full shadow-lg shadow-emerald-500/30 transition-all hover:scale-105"
    >
      <MessageCircle className="w-5 h-5" />
      <span className="text-sm font-bold hidden sm:inline">
        {lang === 'ar' ? 'واتساب' : 'WhatsApp'}
      </span>
    </a>
  );
};
