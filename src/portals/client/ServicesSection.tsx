import React from 'react';
import { Box, Cpu, GraduationCap, Scissors } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ServicesSection: React.FC = () => {
  const { lang } = useApp();

  const items = [
    {
      href: '#courses',
      icon: GraduationCap,
      color: 'from-cyan-500 to-blue-600',
      titleAr: 'كورسات هندسية عملية',
      titleEn: 'Practical Tech Courses',
      descAr: 'Electronics و Arduino و UGV بتطبيق عملي 100% ومشاريع حقيقية وشهادة معتمدة.',
      descEn: 'Electronics, Arduino & UGV tracks with 100% hands-on labs & verified certificates.',
    },
    {
      href: '#projects',
      icon: Cpu,
      color: 'from-blue-600 to-purple-600',
      titleAr: 'تنفيذ مشاريع الطلاب',
      titleEn: 'Student Projects Lab',
      descAr: 'مساعدة كاملة في مشاريع الكليات والتخرج من التصميم والتصنيع لحد الكود والتوثيق.',
      descEn: 'End-to-end graduation & semester projects from CAD & hardware to firmware.',
    },
    {
      href: '#quote-3d',
      icon: Box,
      color: 'from-cyan-400 to-indigo-600',
      titleAr: 'طباعة 3D بتسعير فوري',
      titleEn: 'Instant 3D Printing',
      descAr: 'ارفع ملف STL/OBJ/3MF وشوف المجسم ووزنه بالجرام واضبط الـ Infill واعرف السعر فوراً.',
      descEn: 'Upload STL/OBJ/3MF, inspect in 3D, tune infill & get live gram/price quote.',
    },
    {
      href: '#quote-laser',
      icon: Scissors,
      color: 'from-purple-500 to-fuchsia-600',
      titleAr: 'تقطيع وحفر ليزر',
      titleEn: 'Laser Cutting & Engraving',
      descAr: 'خشب MDF، أبلكاش، وأكريليك بدقة عالية — ارفع DXF/SVG واعرف الوقت والتكلفة فوراً.',
      descEn: 'MDF, Plywood & Acrylic precision cutting — upload DXF/SVG for instant time & cost.',
    },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.titleEn}
              href={item.href}
              className="group glass-card rounded-2xl p-6 hover:border-botrix-cyan/60 hover:-translate-y-1 transition-all shadow-sm hover:shadow-glow-sm"
            >
              <div
                className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center text-white mb-4 shadow-lg`}
              >
                <Icon className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mb-2">
                {lang === 'ar' ? item.titleAr : item.titleEn}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {lang === 'ar' ? item.descAr : item.descEn}
              </p>
            </a>
          );
        })}
      </div>
    </section>
  );
};
